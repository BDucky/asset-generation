import {
  CreateAssetInput,
  AssetType,
  DeleteAssetInput,
  AssetVariation,
  AssetVariationData,
  AssetVariationInput,
} from '@shared/API';
import { generateRandomString } from '@shared/helpers/filename';
import AssetApi from '@shared/api/assetApi';

export default class GlobalReplaceService {
  private static async getAssetByChecksum(checksum: string) {
    return await AssetApi.getAssetByChecksum({
      checksum,
      assetType: AssetType.GRAPHIC,
    });
  }

  public static async handlerReplaceAsset(createAssetInput: CreateAssetInput) {
    try {
      if (!createAssetInput.assetId) {
        return;
      }

      console.log('handlerReplaceAsset createAssetInput:', JSON.stringify(createAssetInput));
      const assetByChecksum = await this.getAssetByChecksum(createAssetInput.checksum);
      if (assetByChecksum && assetByChecksum.assetId) {
        const assetDetail = await AssetApi.getAssetDetail({
          assetId: assetByChecksum.assetId,
          assetType: AssetType.GRAPHIC,
          assetVariations: [
            AssetVariation.ORIGINAL,
            AssetVariation.THUMBNAIL,
            AssetVariation.ENCRYPT,
            AssetVariation.OPTIMIZED,
          ],
        });

        if (!assetDetail) {
          return;
        }
        console.log('handlerReplaceAsset assetDetail byChecksum:', JSON.stringify(assetDetail));
        const assetVariationsData = [...assetDetail.assetVariations ?? []] as AssetVariationData[];
        const assetVariations = assetVariationsData.map((assetVariation) => {
          return {
            assetVariation: assetVariation.assetVariation,
            filePath: assetVariation.filePath,
            fileSize: assetVariation.fileSize,
          } as AssetVariationInput;
        });
        createAssetInput.assetVariations = assetVariations;
        createAssetInput.checksum = `${createAssetInput.checksum}-${generateRandomString(4)}-replaced`;
      }

      const deleteAssetInput: DeleteAssetInput = {
        orgId: createAssetInput.orgId,
        assetId: createAssetInput.assetId,
        maintainAssociations: true,
      };
      console.log('handlerReplaceAsset deleteAssetInput:', JSON.stringify(deleteAssetInput));
      const deleteAssetResult = await AssetApi.deleteAsset(deleteAssetInput);
      console.log('handlerReplaceAsset deleteAssetResult:', JSON.stringify(deleteAssetResult));

      console.log('handlerReplaceAsset createAssetInput:', JSON.stringify(createAssetInput));
      const createAssetResult = await AssetApi.createAsset(createAssetInput);
      console.log('handlerReplaceAsset createAssetResult:', JSON.stringify(createAssetResult));
    } catch (error) {
      console.log('handlerReplaceAsset Error:', error);
    }
  }
}
