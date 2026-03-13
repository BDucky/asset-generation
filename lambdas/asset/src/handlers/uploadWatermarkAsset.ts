import { SQSEvent, Context, SQSRecord } from 'aws-lambda';
import { AssetVariation, AssetType, AddAssetVariationInput } from '@shared/API';
import { SentryService } from '@shared/services/sentry';
import AssetApi from '@shared/api/assetApi';
import WatermarkService from '@shared/services/assets/watermark';

export const handler = SentryService.awsLambdaWrapHandler(async (event: SQSEvent, context: Context) => {
  console.log('Handler UploadWatermarkAsset >>> Event:', JSON.stringify(event));
  await Promise.all(
    event.Records.map(async (record: SQSRecord) => {
      console.log('Handler UploadWatermarkAsset >>> SQSRecord:', record.body);
      const input = JSON.parse(record.body);
      const action = 'upload-watermark-asset';
      const transaction = SentryService.startTransaction(action);

      try {
        const asset = await AssetApi.getAssetDetail({
          assetId: input.assetId,
          assetType: AssetType.GRAPHIC,
          assetVariations: [AssetVariation.OPTIMIZED, AssetVariation.DEMO_WATERMARK],
        });
        console.log('Handler UploadWatermarkAsset >>> Asset:', JSON.stringify(asset));

        if (!asset || !asset.attributes) {
          transaction.end();
          return;
        }

        const assetVariations = [...asset.assetVariations ?? []];
        const assetVariationOptimized = assetVariations.find(variation => variation?.assetVariation === AssetVariation.OPTIMIZED);
        const assetVariationDemo = assetVariations.find(variation => variation?.assetVariation === AssetVariation.DEMO_WATERMARK);
        const assetAttributes = JSON.parse(asset.attributes);

        const promises = [];
        if (input.watermarkDemo) {
          promises.push(AssetApi.updateAsset({
            assetId: asset.assetId,
            assetType: asset.assetType,
            assetSubType: asset.assetSubType,
            watermarkDemo: input.watermarkDemo,
          }));
        }

        const watermarkInput = {
          orgId: asset.orgId,
          optimizedKey: `${assetVariationOptimized?.filePath}`,
          origWidth: assetAttributes.origWidth,
          origHeight: assetAttributes.origHeight,
        };
        const assetVariationWatermark = await WatermarkService.getAssetVariationWatermark(watermarkInput);
        const assetVariationInput: AddAssetVariationInput = {
          assetId: asset.assetId,
          ...assetVariationWatermark || {} as AddAssetVariationInput,
        };

        if (!assetVariationDemo) {
          promises.push(AssetApi.addAssetVariation(assetVariationInput));
        } else {
          promises.push(AssetApi.updateAssetVariation(assetVariationInput));
        }

        const result = await Promise.all(promises);
        console.log('Handler UploadWatermarkAsset >>> Result:', JSON.stringify(result));
        transaction.end();
      } catch (error) {
        console.log('Handler UploadWatermarkAsset >>> Error:', JSON.stringify(error));
        SentryService.captureException(context, { error, input, action });
        transaction.end();
      }
    })
  );
});
