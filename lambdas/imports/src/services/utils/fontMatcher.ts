import { AssetMeta } from '@shared/API';
import { LessInfoCorjlAsset } from '@imports/types';
import { ASSET_UPLOAD_CONSTANTS, STYLE_DESCRIPTORS } from '../constants';
import AssetApi from '@imports/api/assetApi';

export class FontMatcher {
  private static fontMatchCache = new Map<string, LessInfoCorjlAsset>();

  /**
   * Calculate Levenshtein distance between two strings
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const m = str1.length;
    const n = str2.length;
    const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(
            dp[i - 1][j] + 1,    // deletion
            dp[i][j - 1] + 1,    // insertion
            dp[i - 1][j - 1] + 1 // substitution
          );
        }
      }
    }

    return dp[m][n];
  }

  /**
   * Calculate similarity score between two font names
   * Higher score = better match (0-100 scale)
   */
  static calculateFontSimilarity(searchName: string, fontName: string): number {
    const search = searchName.toLowerCase().trim();
    const font = fontName.toLowerCase().trim();

    // Exact match
    if (search === font) return 100;

    // Check if one contains the other
    if (font === search || search === font) return 95;

    // Font starts with search term
    if (font.startsWith(search + ' ') || font.startsWith(search + '-')) return 90;

    // Search term is the base name
    if (font.startsWith(search)) return 85;

    // Font name without style descriptors matches
    const fontWithoutStyles = STYLE_DESCRIPTORS.reduce((name, style) =>
      name.replace(new RegExp(style, 'gi'), ''), font).trim();
    if (fontWithoutStyles === search) return 80;

    // Check word boundaries
    const searchRegex = new RegExp(`\\b${search}\\b`, 'i');
    if (searchRegex.test(font)) return 75;

    // Font contains search term
    if (font.includes(search)) {
      const index = font.indexOf(search);
      if (index > 0 && font[index - 1].match(/[a-z]/i)) return 40;
      return 60;
    }

    // Calculate Levenshtein distance for fuzzy matching
    const distance = this.levenshteinDistance(search, font);
    const maxLength = Math.max(search.length, font.length);
    const similarity = (1 - distance / maxLength) * 50;

    return Math.max(0, similarity);
  }

  /**
   * Get the best matching font from available options
   */
  static async getPriorityFontMeta(
    orgId: string,
    currentFontFamily: string,
    corjlFontMetas: AssetMeta[]
  ): Promise<AssetMeta | undefined> {
    if (!corjlFontMetas || corjlFontMetas.length === 0) {
      return undefined;
    }

    // Calculate similarity scores
    const fontsWithScores = corjlFontMetas.map(meta => ({
      meta,
      similarity: this.calculateFontSimilarity(currentFontFamily, meta.name),
      isOrgOwned: meta.orgId === orgId,
      isShared: AssetApi.getSharedOrgIds().includes(String(meta.orgId))
    }));

    // Sort by priority
    fontsWithScores.sort((a, b) => {
      const scoreDiff = Math.abs(a.similarity - b.similarity);
      if (scoreDiff <= ASSET_UPLOAD_CONSTANTS.FONT_SIMILARITY_CLOSE_RANGE) {
        if (a.isOrgOwned && !b.isOrgOwned) return -1;
        if (!a.isOrgOwned && b.isOrgOwned) return 1;
        if (a.isShared && !b.isShared) return -1;
        if (!a.isShared && b.isShared) return 1;
      }
      return b.similarity - a.similarity;
    });

    // Log top matches for debugging
    if (fontsWithScores.length > 0) {
      console.log(`Font matching for "${currentFontFamily}":`);
      const topMatches = fontsWithScores.slice(0, 3);
      topMatches.forEach((f, i) => {
        console.log(`  ${i + 1}. "${f.meta.name}" (score: ${f.similarity.toFixed(1)}, org: ${f.isOrgOwned ? 'owned' : f.isShared ? 'shared' : 'other'})`);
      });
    }

    // Return best match if above threshold
    const bestMatch = fontsWithScores[0];
    if (bestMatch && bestMatch.similarity >= ASSET_UPLOAD_CONSTANTS.FONT_SIMILARITY_THRESHOLD) {
      return bestMatch.meta;
    }

    console.log(`No good match found for "${currentFontFamily}" (best score: ${bestMatch?.similarity.toFixed(1)})`);
    return undefined;
  }

  /**
   * Get cached font or find best match
   */
  static async getMatchingFont(
    orgId: string,
    fontFamily: string
  ): Promise<LessInfoCorjlAsset | undefined> {
    const cacheKey = `${orgId}:${fontFamily}`;
    const cachedFont = this.fontMatchCache.get(cacheKey);

    if (cachedFont) {
      console.log(`Font "${fontFamily}" found in cache`);
      return cachedFont;
    }

    // Search for font
    let searchResults = await AssetApi.searchFonts(orgId, fontFamily);
    let corjlFontMetas = (searchResults?.items ?? []) as AssetMeta[];

    // Try partial search if exact fails
    if (corjlFontMetas.length === 0) {
      const firstWord = fontFamily.split(/[\s-]/)[0];
      if (firstWord !== fontFamily) {
        console.log(`Trying partial search with "${firstWord}"`);
        searchResults = await AssetApi.searchFonts(orgId, firstWord);
        corjlFontMetas = (searchResults?.items ?? []) as AssetMeta[];
      }
    }

    const corjlFontMeta = await this.getPriorityFontMeta(orgId, fontFamily, corjlFontMetas);

    if (corjlFontMeta) {
      const fontAsset: LessInfoCorjlAsset = {
        assetId: corjlFontMeta.assetId,
        filePath: `${corjlFontMeta.optimizedFilePath}`,
        name: corjlFontMeta.name,
        filename: corjlFontMeta.filename,
        attributes: corjlFontMeta.attributes ? JSON.parse(corjlFontMeta.attributes) : {},
        originFontFamily: fontFamily,
      };
      this.fontMatchCache.set(cacheKey, fontAsset);
      return fontAsset;
    }

    return undefined;
  }

  static clearCache(): void {
    this.fontMatchCache.clear();
  }
}