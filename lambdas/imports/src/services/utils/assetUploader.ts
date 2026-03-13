import fetch from 'node-fetch';
import { AssetType, AssetMeta } from '@shared/API';
import { ASSET_UPLOAD_CONSTANTS } from '../constants';
import {
  generateChecksum,
  getBufferFile,
  isBase64,
  generateFilenameFromBase64,
  isSvgContent
} from '@shared/helpers/file';
import {
  generateRandomString,
  extractFilename,
  extractFileExtension,
} from '@shared/helpers/filename';
import { kebaCase } from '@shared/helpers/string';
import { getKeyWordsAndPathsFromSvgContent } from '@shared/helpers/svg';
import AssetApi from '@imports/api/assetApi';
import { getUploadPrefixByType, delay } from '@shared/helpers/utility';
import S3Service from '@shared/services/s3';

export class AssetUploader {
  /**
   * Upload image content to S3 and wait for processing
   */
  static async uploadImageContent(
    orgId: string,
    urlOrContent: string
  ): Promise<AssetMeta | undefined> {
    const metadata: Record<string, string> = {
      org_id: orgId,
      is_import: 'true',
      asset_type: AssetType.GRAPHIC,
      no_notify: 'true',
    };

    const { buffer, filePath } = await this.prepareUpload(orgId, urlOrContent, metadata);

    if (!buffer || !filePath) {
      console.error('Failed to prepare upload for content');
      return undefined;
    }

    console.log('Uploading to S3:', filePath);
    await S3Service.put({
      Bucket: `${process.env.S3_USER_UPLOAD_BUCKET_ID}`,
      Body: buffer,
      Key: filePath,
      ContentType: 'text/plain',
      Metadata: metadata,
    });

    return await this.waitForAssetProcessing(orgId, buffer);
  }

  /**
   * Prepare upload by processing content and generating file path
   */
  private static async prepareUpload(
    orgId: string,
    urlOrContent: string,
    metadata: Record<string, string>
  ): Promise<{ buffer?: Buffer; filePath?: string }> {
    let buffer: Buffer | undefined;
    let filePath = '';
    let filename = '';

    if (isSvgContent(urlOrContent)) {
      buffer = await getBufferFile(urlOrContent);
      filename = generateFilenameFromBase64(urlOrContent, 'svg', true);
      const privatePath = getUploadPrefixByType(filename);
      filePath = `${privatePath}us-west-2:imports/${orgId}/${generateRandomString(4)}-${kebaCase(filename)}`;
    } else if (isBase64(urlOrContent)) {
      buffer = await getBufferFile(urlOrContent);
      const extension = urlOrContent.split(';')[0].split('/')[1];
      filename = generateFilenameFromBase64(urlOrContent, extension, true);
      const privatePath = getUploadPrefixByType(filename);
      filePath = `${privatePath}us-west-2:imports/${orgId}/${kebaCase(filename)}`;
    } else {
      // Handle URL
      filename = extractFilename(urlOrContent);
      const extension = extractFileExtension(filename);
      const privatePath = getUploadPrefixByType(filename);
      filePath = `${privatePath}us-west-2:imports/${orgId}/${generateRandomString(4)}-${kebaCase(filename)}`;

      // Extract SVG keywords if applicable
      if (extension === 'svg') {
        try {
          const response = await fetch(urlOrContent);
          const svgContent = await response.text();
          const keywords = getKeyWordsAndPathsFromSvgContent(svgContent).keywords;
          if (keywords) {
            metadata.keywords = keywords;
          }
        } catch (error) {
          console.error('Failed to extract SVG keywords:', error);
        }
      }

      // Fetch content
      try {
        const response = await fetch(urlOrContent);
        buffer = await response.buffer();
      } catch (error) {
        console.error('Failed to fetch URL content:', error);
        return {};
      }
    }

    return { buffer, filePath };
  }

  /**
   * Wait for asset to be processed after upload
   */
  private static async waitForAssetProcessing(
    orgId: string,
    buffer: Buffer
  ): Promise<AssetMeta | undefined> {
    const checksum = generateChecksum(buffer);

    for (let attempt = 0; attempt < ASSET_UPLOAD_CONSTANTS.MAX_UPLOAD_RETRIES; attempt++) {
      const corjlAsset = await AssetApi.getAssetByOrgId(
        orgId,
        checksum,
        AssetType.GRAPHIC
      );

      if (corjlAsset) {
        return corjlAsset;
      }

      await delay(ASSET_UPLOAD_CONSTANTS.RETRY_DELAY_MS);
    }

    console.error(`Asset processing timeout after ${ASSET_UPLOAD_CONSTANTS.MAX_UPLOAD_RETRIES} attempts`);
    return undefined;
  }
}