import { S3Event, Context } from "aws-lambda";
import Mime from "mime-types";
import { 
  CreateAssetInput,
  Asset,
  AssetType,
  AssetSubType,
} from "@shared/API";
import { OriginalFileMetadata } from "@asset/types";
import { MetaDataUploadAsset } from "@shared/types";
import { getDataFromReturnedError, getPusherChannel } from "@shared/helpers/utility";
import { generateChecksum } from "@shared/helpers/file";
import { fileNameFromS3Key, generateRandomString } from "@shared/helpers/filename";
import { getNameFromFile, decodeURICatch } from "@shared/helpers/string";
import { SentryService } from "@shared/services/sentry";
import S3Service from "@shared/services/s3";
import AssetApi from "@shared/api/assetApi";
import Corjl1Api from "@shared/api/corjl1Api";
import PusherService from '@shared/services/pusher';
import GlobalReplaceService from '@shared/services/assets/globalReplace';
import AssetUploader from "@asset/uploaders/assetUploader";

const updateAssetIdForCorjl1 = async (metadata: MetaDataUploadAsset, asset: Asset) => {
  if (metadata.corjl_version != '1') {
    return;
  }

  console.log('Update corjl2AssetId For Corjl1: ' , metadata.corjl1_asset_id, ' | ', asset.assetId);
  const attributes = JSON.parse(asset?.attributes || '{}');
  await Corjl1Api.updateAssetIdForCorjl1(Number(metadata.corjl1_asset_id), {
    orgId: metadata.org_id,
    userId: Number(metadata.corjl1_user_id),
    corjl2AssetId: asset.assetId,
    assetType: metadata.asset_type,
    assetSubType: metadata.asset_sub_type,
    source: metadata.source,
    dataSources: metadata.data_sources,
    attributes,
  });
}

const handlerAsset = async (metadata: MetaDataUploadAsset, processedAsset: CreateAssetInput) => {
  try {
    const notify = metadata.no_notify === 'true' ? false : true;
    const name = decodeURICatch(metadata.name || processedAsset.name);
    const createAssetInput: CreateAssetInput = {
      ...processedAsset,
      notify,
      name,
      createdAt: metadata.created_at,
      updatedAt: metadata.updated_at,
      keywords: metadata.keywords,
    };
    if (createAssetInput.orgId?.startsWith('GS') && metadata?.user_id) {
      createAssetInput.cognitoUserId = metadata.user_id;
    }

    const tagIdsToAddAsset: string[] = JSON.parse(metadata?.tags || "[]");
    const setIdToAddAsset = metadata?.set_id;
    if (setIdToAddAsset) {
      tagIdsToAddAsset.push(setIdToAddAsset);
    }
    if (tagIdsToAddAsset.length) {
      createAssetInput.itemSets = [...new Set(tagIdsToAddAsset)];
    }

    if (metadata.replace_asset_id) {
      createAssetInput.assetId = metadata.replace_asset_id;
      await GlobalReplaceService.handlerReplaceAsset(createAssetInput);
      return;
    }

    console.log(JSON.stringify(createAssetInput), 'createAssetInput');
    const asset = await AssetApi.createAsset(createAssetInput);
    console.log(JSON.stringify(asset), 'createAsset...');

    await updateAssetIdForCorjl1(metadata, asset);
  } catch (error: any) {
    const asset = getDataFromReturnedError(error);
    if (asset) {
      console.log('Duplicate Asset Uploaded:', JSON.stringify(asset));
      await updateAssetIdForCorjl1(metadata, asset);
      return;
    }
    console.error('HandlerAsset Error:', JSON.stringify(error));
    throw new Error(error);
  }
}

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {
  console.log('Event', JSON.stringify(event));

  await Promise.all(
    event.Records.map(async (record) => {
      const srcKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
      const srcBucket = record.s3.bucket.name;
      const s3File = await S3Service.get(srcKey, srcBucket);
      const originalMetadata = s3File.Metadata as unknown as MetaDataUploadAsset;
      console.log(originalMetadata, 'originalMetadata...');
      const s3eTag = record.s3.object.eTag;

      const action = `s3 upload handler for ${srcBucket}:${srcKey}`;
      const transaction = SentryService.startTransaction(action);
      SentryService.setUser({ orgId: originalMetadata.org_id });

      try {
        const mimeType = Mime.lookup(srcKey);
        if (!mimeType) {
          throw new Error('FileType not found.');
        }
        console.log('mimeType', mimeType);

        const getHeicOrigFileMetadata = () => {
          if (!originalMetadata?.original_file) {
            return undefined;
          }
          const originalFile: OriginalFileMetadata = JSON.parse(originalMetadata.original_file || '{}');
          if (['image/heic', 'image/heif'].includes(originalFile.mimeType)) {
            return originalFile;
          }
        }

        const getChecksum = (): string => {
          const heicOrigFileMetadata = getHeicOrigFileMetadata();
          if (heicOrigFileMetadata) {
            return heicOrigFileMetadata.checksum;
          }
          const checksum: string = generateChecksum(s3File.Body as Buffer);
          const assetSubType = s3File.Metadata?.asset_sub_type as AssetSubType;
          return assetSubType === AssetSubType.BACKGROUND ? `${checksum}-background` : checksum;
        }

        const getEtagForCreateAsset = (): string => {
          const heicOrigFileMetadata = getHeicOrigFileMetadata();
          if (heicOrigFileMetadata) {
            return heicOrigFileMetadata.eTag;
          }
          return s3eTag;
        }

        let checksum: string = `${getChecksum()}-${generateRandomString(4)}`;
        let assetByChecksum = await AssetApi.getAssetByChecksum({
          checksum,
          assetType: AssetType.GRAPHIC,
        });

        const isMigration: boolean = originalMetadata?.corjl_version === '1';
        const isReplaceAsset = isMigration && originalMetadata.replace_asset_id && assetByChecksum;
        if (isReplaceAsset) {
          assetByChecksum = undefined;
          checksum = `${checksum}-${generateRandomString(4)}-replaced`;
        }

        console.log('assetByChecksum', JSON.stringify(assetByChecksum));
        if (assetByChecksum) {
          const getAttributes = (): string => {
            const isMigration: boolean = originalMetadata?.corjl_version === '1';
            if (!isMigration) {
              return assetByChecksum?.attributes || '{}';
            }
            const attrs = JSON.parse(assetByChecksum?.attributes || '{}');
            return JSON.stringify({
              ...attrs,
              isMigration: true,
            });
          };
          const filename = fileNameFromS3Key(srcKey);
          const subType = s3File.Metadata?.asset_sub_type as AssetSubType;
          const assetSubType = subType && Object.values(AssetSubType)?.includes(subType) ? subType : AssetSubType.IMAGE;
          const assetInput: CreateAssetInput = {
            filename,
            assetType: AssetType.GRAPHIC,
            assetSubType,
            assetVariations: [],
            checksum,
            eTag: getEtagForCreateAsset(),
            attributes: getAttributes(),
            name: decodeURICatch(originalMetadata.name || getNameFromFile(filename)),
            orgId: originalMetadata.org_id,
            keywords: originalMetadata.keywords,
          };
          await handlerAsset(originalMetadata, assetInput);
        } else {
          const assetUploader = new AssetUploader(s3File, srcBucket, srcKey);
          const assetProcessed = await assetUploader.processUpload(checksum, s3eTag);
          const { noAssetUpload, processedAsset } = assetProcessed;
  
          if (noAssetUpload) {
            console.log('Not send data graphql to pusher');
            return;
          }
  
          if (!processedAsset) {
            throw new Error('Unable to process image from source:');
          }
  
          await handlerAsset(originalMetadata, { ...processedAsset, eTag: getEtagForCreateAsset(), checksum });
        }

        transaction.end();
      } catch (error: any) {
        // console.error(error, error.message, 'Error...');
        // const input = { srcKey, srcBucket, originalMetadata };
        // SentryService.captureException(context, { error, input, action });
        // const filename: string = fileNameFromS3Key(srcKey);
        // const pusherChannel: string = getPusherChannel(originalMetadata);
        // await PusherService.trigger(pusherChannel, 'GRAPHIC-uploaded', {
        //   asset: {
        //     eTag: s3eTag,
        //     filename,
        //     name: originalMetadata.name || getNameFromFile(filename),
        //     assetType: originalMetadata.asset_type,
        //   },
        //   status: {
        //     code: 415,
        //     message: error.message || 'Unable To Process Asset',
        //   },
        // });
        // transaction.end();
      }
    })
  );
});
