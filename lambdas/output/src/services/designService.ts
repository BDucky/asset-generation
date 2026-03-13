import {
  PageSection,
  AssetVariation,
  AssetType,
  AssetSubType,
  EditorType,
} from '@shared/API';
import {
  CustomAssetMeta,
  PagePayloadData,
  CalculateAndUpdatePageSectionsInput,
  MasterElement,
  ImageAttributes,
  ElementType,
  MasterBaseObjectElement,
  ResultListAssetIdsFromPageSections,
  GenerateDesignPage,
  MasterBackgroundElement,
} from '@output/types';
import { clone } from '@shared/helpers/utility';
import { decryptData, encryptData } from '@shared/helpers/crypto';
import { replacer } from '@shared/helpers/mdoStringify';
import AssetApi from '@output/api/assetApi';
import DesignApi from '@output/api/designApi';

export const elementTypeMapAsset: Record<string, { assetType: AssetType; assetSubType: AssetSubType }> = {
  default: {
    assetType: AssetType.GRAPHIC,
    assetSubType: AssetSubType.IMAGE,
  },
  shape: {
    assetType: AssetType.GRAPHIC,
    assetSubType: AssetSubType.SHAPE,
  },
  line: {
    assetType: AssetType.GRAPHIC,
    assetSubType: AssetSubType.LINE,
  },
  textbox: {
    assetType: AssetType.FONT,
    assetSubType: AssetSubType.WOFF,
  },
  'clipping-text': {
    assetType: AssetType.FONT,
    assetSubType: AssetSubType.WOFF,
  },
  background: {
    assetType: AssetType.GRAPHIC,
    assetSubType: AssetSubType.BACKGROUND,
  },
};

/**
 * Handles getting the Assets for Design pages, and optimizing assets for thumbnail generation
 */
export default class DesignService {

  /**
   * Given a list of PageSections, uses each one's encrypted payload to get a list of Assets used on that page.
   * @param pageSections
   * @param orgId 
   * @param imageVariation - determines which variation of the asset to fetch
   * @returns 
   */
  static async getAssetsForPageSections(pageSections: PageSection[], orgId: string, assetVariation: AssetVariation, editorType: EditorType): Promise<CustomAssetMeta[]> {
    const { elementAssetIds, backgroundAssetIds, gifV2AssetIds } = this.getListAssetIdsFromPageSections(pageSections, orgId);
    // Dedupe the list of assets based on their assetId

    // GIF V2 requires direct URL access for downloading in SVG Editor (via getFullFilePathFromAssetsForGifV2).
    // AssetVariation.ORIGINAL is restricted and doesn't support direct URL access,
    // so we use OPTIMIZED_MOBILE for ORIGINAL requests (page output), and THUMBNAIL for thumb output
    const assetVariationForGifV2 = assetVariation === AssetVariation.ORIGINAL ? AssetVariation.OPTIMIZED_MOBILE : AssetVariation.THUMBNAIL;
    const [ elementAssets, backgroundAssets, gifV2Assets ] = await Promise.all([
      AssetApi.getListAssetsByIds({ assetIds: elementAssetIds, assetVariation }),
      AssetApi.getListAssetsByIds({ assetIds: backgroundAssetIds, assetVariation }),
      AssetApi.getListAssetsByIds({ assetIds: gifV2AssetIds || [], assetVariation: assetVariationForGifV2 }),
    ]);

    const resultAssetList = await Promise.all([
      AssetApi.getFullFilePathFromAssets(elementAssets, false, assetVariation),
      AssetApi.getFullFilePathFromAssets(backgroundAssets, true, assetVariation),
      AssetApi.getFullFilePathFromAssets(gifV2Assets, false, assetVariation),
    ]);

    const listAssets = [...resultAssetList[0], ...resultAssetList[1], ...resultAssetList[2]];
    return listAssets;
  }
  

  private static decryptPageSectionPayload(payload: string | undefined | null, orgId: string): PagePayloadData {
    const encryptedPayload = payload ?? '{}';
    let decryptedPayload: PagePayloadData = {
      objectMap: { dataType: 'Map', value: [] },
      orderArray: [],
    };

    try {
      const payload = decryptData(encryptedPayload, orgId);
      decryptedPayload = payload ? JSON.parse(payload) : decryptedPayload;
    } catch (error) {
      console.error(`decryptPageSectionPayload(): failed to decrypt payload for pageSection: ${orgId}`, encryptedPayload, error);
      // Check if this looks like encrypted data that failed to decrypt (not just empty or malformed JSON)
      if (encryptedPayload && encryptedPayload.length > 100 && !encryptedPayload.startsWith('{')) {
        // This appears to be encrypted data that we couldn't decrypt - this is a critical error
        throw new Error(`Critical: Unable to decrypt page section payload. This will result in blank output. ${error}`);
      }
      // For other cases (empty payload, malformed JSON), continue with empty data
    }
    return decryptedPayload;
  }

  private static getAssetIdsFromMasterElement(masterElement: MasterElement): ResultListAssetIdsFromPageSections {
    let elementAssetIds: Array<string> = [];
    let backgroundAssetIds: Array<string> = [];
    let gifV2AssetIds: Array<string> = []; // gif converted to mp4

    const { originalClipPathObject, originalImageObject } = masterElement;

    if (originalClipPathObject?.asset?.selected) {
      elementAssetIds.push(originalClipPathObject.asset.selected);
    }

    if (originalImageObject?.asset?.selected) {
      elementAssetIds.push(originalImageObject.asset.selected);
    }

    if (!masterElement.asset || !masterElement.asset.selected) {
      return { elementAssetIds, backgroundAssetIds };
    }

    if (masterElement.type === 'background') {
      backgroundAssetIds.push(`${masterElement.asset.selected}`);
      return { elementAssetIds, backgroundAssetIds };
    }

    const isTextbox = masterElement.type === 'textbox' || masterElement.type === 'clipping-text';
    const isGifV2 = masterElement.type === 'gif-v2';
    if (isTextbox) {
      const { selected, available = [], selectedStyles = [] } = masterElement.asset;
      const assetIds = [...new Set([selected,...available, ...selectedStyles])]
      elementAssetIds.push(...assetIds);
    } else if (isGifV2) {
      gifV2AssetIds.push(masterElement.asset.selected);
    } else {
      elementAssetIds.push(masterElement.asset.selected);
    }

    elementAssetIds = elementAssetIds.filter(assetId => assetId);
    backgroundAssetIds = backgroundAssetIds.filter(assetId => assetId);
    gifV2AssetIds = gifV2AssetIds.filter(assetId => assetId);
    return { elementAssetIds, backgroundAssetIds, gifV2AssetIds };
  }

  /**
   * For each pageSection, decrypts the base64 payload, parses it into a PagePayloadData
   * @param pageSections 
   * @param orgId - used as the key to decrypt the payload
   * @returns a list of AssetInputs
   */
  private static getListAssetIdsFromPageSections(pageSections: PageSection[], orgId: string): ResultListAssetIdsFromPageSections {
    let elementAssetIds: Array<string> = [];
    let gifV2AssetIds: Array<string> = []; // gif converted to mp4
    let backgroundAssetIds: Array<string> = [];
    for (let sectionIndex = 0; sectionIndex < pageSections.length; sectionIndex++) {
      const pagePayloadData = this.decryptPageSectionPayload(pageSections[sectionIndex].payload, orgId);
      if (!pagePayloadData.orderArray) {
        continue;
      }

      // This appears to be assuming the pagePayloadData.objectMap.value array contains pairs of objects, extracting the 2nd item from each pair, and casting them all to MasterElements
      const listElements = Array.from(pagePayloadData.objectMap.value, ([, val]) => val) as MasterElement[];
      for (let i = 0; i < listElements.length; i++) {
        const res = this.getAssetIdsFromMasterElement(listElements[i]);
        elementAssetIds = elementAssetIds.concat(res.elementAssetIds);
        backgroundAssetIds = backgroundAssetIds.concat(res.backgroundAssetIds);
        if (res.gifV2AssetIds?.length) {
          gifV2AssetIds = gifV2AssetIds.concat(res.gifV2AssetIds);
        }
      }
    }
    return { elementAssetIds, backgroundAssetIds, gifV2AssetIds };
  }

  static recalculateScaleElement(
    element: MasterBaseObjectElement,
    assetMap: Record<string, CustomAssetMeta>,
    isThumb: boolean
  ): MasterBaseObjectElement {
    const asset = assetMap[`${element.asset?.selected}`];
    if (!asset || [AssetType.FONT, AssetType.SHAPE].includes(asset.assetType)) {
      return element;
    }

    const assetAttributes = JSON.parse(asset.attributes ?? '{}') as ImageAttributes;
    if ([AssetSubType.SVG, AssetSubType.SHAPE].includes(asset.assetSubType) || assetAttributes.format == 'svg') {
      return element;
    }

    const isStillOptimizedImage = asset.filePath.indexOf('/optimized/') !== -1;
    if(isStillOptimizedImage) {
      return element;
    }

    const {
      thumbWidth,
      thumbHeight,
      optimizeWidth,
      optimizeHeight,
      origWidth,
      origHeight
    } = assetAttributes; 
    const elementWidth = element.width ?? optimizeWidth;
    const elementHeight = element.height ?? optimizeHeight;
    const ratioWidth = isThumb ? thumbWidth : origWidth;
    const ratioHeight = isThumb ? thumbHeight : origHeight;
    const scaleX = (optimizeWidth / ratioWidth);
    const scaleY = (optimizeHeight / ratioHeight);
    element.scaleX = (element.scaleX ?? 1) * scaleX;
    element.scaleY = (element.scaleY ?? 1) * scaleY;
    element.width = elementWidth * (ratioWidth / optimizeWidth);
    element.height = elementHeight * (ratioHeight / optimizeHeight);
    if (element.cropX) {
      element.cropX = element.cropX / scaleX;
    }

    if (element.cropY) {
      element.cropY = element.cropY / scaleX;
    }

    element.imageScaleX = scaleX;
    element.imageScaleY = scaleY;
    element.imageWidth = optimizeWidth;
    element.imageHeight = optimizeHeight;
    return element;
  }

  /**
   * Updates the base64 payloads of each PageSection in the given designPage so that every non-image asset inside it has been scaled down/optimized for use in a thumbnail image.
   * @param input 
   * @returns a list of PageSections with their updated base64 payloads
   */
  static convertElementsInPayloadPageSections(input: CalculateAndUpdatePageSectionsInput): {
    pageSections: PageSection[],
    isChromiumExportPdf: boolean,
  } {

    let isChromiumExportPdf = false;
    const checkHasGradientInMasterElementTextbox = (element: MasterElement): boolean => {
      if (element.type !== 'textbox') {
        return false;
      }
      const { backstage = {} } = element;
      const { gradient } = backstage;
      if (gradient && gradient.enabled) {
        return element.type === 'textbox';
      }
      return false;
    }

    const checkHasFilterInMasterElementClippingText = (element: MasterElement, masterElementMap: any[]): boolean => {
      if (!Object.keys(element?.backstage?.clipPath ?? {}).length || !element?.backstage?.clipPath) {
        return false;
      }

      const elementKeyClipPath = element?.backstage?.clipPath.elementKey;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const [_, masterClipPath] = (masterElementMap as any).find((item: any) => Boolean((item as any)[0] === elementKeyClipPath)) || [];
      if (!masterClipPath) {
        return false;
      }
      const isClippingText = element.type === 'image' && masterClipPath.type === 'textbox';
      const isHasOuterflow = Boolean(masterClipPath?.backstage?.outerGlow?.enabled);
      const isHasDropShadow = Boolean(masterClipPath?.backstage?.shadow?.enabled);
      return isClippingText && (isHasOuterflow || isHasDropShadow);
    }

    // const checkHasMultiStyleInMasterElementTextbox = (element: MasterElement): boolean => {
    //   if (element.type !== 'textbox') {
    //     return false;
    //   }
    //   const { styles = {} } = element as any;
    //   return Object.keys(styles)?.length >= 1;
    // }

    const { designPage, assets } = input;
    const isThumb = input.imageVariation === AssetVariation.THUMBNAIL;
    const pageSections = clone(designPage.pageSections);
    const assetMap: Record<string, CustomAssetMeta> = {};
    assets.forEach(asset => assetMap[asset.assetId] = asset);
    const isSvgEditor = designPage.editorType == EditorType.SVG;
    const masterElementTypeNotCalculate: ElementType[] = [
      'gif',
      'group',
      'line-shape',
      'shape',
      'svg',
      'textbox',
    ];

    for (let sectionIndex = 0; sectionIndex < pageSections.length; sectionIndex++) {
      const pagePayloadData = this.decryptPageSectionPayload(pageSections[sectionIndex].payload, designPage.orgId);
      if (!pagePayloadData.orderArray) {
        continue;
      }

      const masterElementMap = new Map<string, MasterElement>();
      for (const [key, element] of pagePayloadData.objectMap.value) {
        let masterElement = element as MasterElement;
        if (masterElement.type === 'gif') {
          masterElement.loadGifAsImage = true;
        }

        if (!isChromiumExportPdf) {
          isChromiumExportPdf =
            checkHasGradientInMasterElementTextbox(masterElement)
            // || checkHasMultiStyleInMasterElementTextbox(masterElement)
            || checkHasFilterInMasterElementClippingText(masterElement, pagePayloadData.objectMap.value as any)
          ;
        }

        const isNotCalculateSize = masterElementTypeNotCalculate.includes(masterElement.type);
        if (isSvgEditor || isNotCalculateSize) {
          masterElementMap.set(key, masterElement);
          continue;
        }

        masterElement = this.recalculateScaleElement(masterElement, assetMap, isThumb);
        const { originalClipPathObject, originalImageObject } = masterElement;
        if (originalClipPathObject) {
          masterElement.originalClipPathObject = this.recalculateScaleElement(originalClipPathObject, assetMap, isThumb);
        }
      
        if (originalImageObject) {
          masterElement.originalImageObject = this.recalculateScaleElement(originalImageObject, assetMap, isThumb);
        }

        masterElementMap.set(key, masterElement);
      }

      // Use the calculated asset attributes to generate a new encypted base64 payload for this pageSection   
      pagePayloadData.objectMap.value = [...masterElementMap.entries()];
      const payload = JSON.stringify(pagePayloadData, replacer);
      const newPayloadEncrypt = encryptData(payload, designPage.orgId);
      pageSections[sectionIndex].payload = newPayloadEncrypt;
    }

    return {
      pageSections: pageSections as PageSection[],
      isChromiumExportPdf,
    };
  }

  static async getListMasterElementsFromPageSections(pageSections: PageSection[], orgId: string): Promise<Array<MasterElement[]>> {
    const result: Array<MasterElement[]> = [];
    for (let sectionIndex = 0; sectionIndex < pageSections.length; sectionIndex++) {
      const pagePayloadData = this.decryptPageSectionPayload(pageSections[sectionIndex].payload, orgId);
      const listElements = Array.from(pagePayloadData.objectMap.value, ([, val]) => val) as MasterElement[];
      result[sectionIndex] = listElements;
    }
    return result;
  }

  static async getDefaultDisplayPageBleed(designPage: GenerateDesignPage, showBleed = false): Promise<boolean> {
    try {
      if (showBleed || designPage.editorType !== EditorType.SVG) {
        return false;
      }

      const hasBackgroundImage = designPage.pageSections.some(section => {
        const payload = this.decryptPageSectionPayload(section.payload, designPage.orgId);

        return Array.from(payload.objectMap.value).some(([, element]) => {
          const masterElement = element as MasterBackgroundElement;
          const isVisible = masterElement.visible ?? true;
          return isVisible && masterElement.type === 'background' && masterElement.typeBackground === 'image';
        });
      });

      if (!hasBackgroundImage) {
        return false;
      }

      const designDetails = await DesignApi.getDesignDetails(designPage.designId, Number(designPage.version));

      return designDetails?.defaultDisplayPageBleed ?? false;
    } catch {
      return false;
    }
  }
}
