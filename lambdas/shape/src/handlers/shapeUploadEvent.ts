import { Context, S3Event } from "aws-lambda";
import Mime from "mime-types";
import { getNameFromFile } from "@shared/helpers/string";
import { getPusherChannel } from "@shared/helpers/utility";
import { fileNameFromS3Key } from "@shared/helpers/filename";
import S3Service from "@shared/services/s3";
import PusherService from '@shared/services/pusher';
import SvgUploader from "@shape/uploaders/svgUploader";
import { SentryService } from "@shared/services/sentry";
import { handlerAsset } from "@shape/services/shapeService";

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {
  console.log('Event', JSON.stringify(event));

  await Promise.all(
    event.Records.map(async (record) => {
      const srcKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
      const srcBucket = record.s3.bucket.name;
      const s3File = await S3Service.get(srcKey, srcBucket);
      const originalMetadata = s3File.Metadata as any;
      console.log(originalMetadata, 'originalMetadata...');
      const eTag = record.s3.object.eTag;

      const action =`s3 upload handler for ${srcBucket}:${srcKey}`;
      const transaction = SentryService.startTransaction(action);
      SentryService.setUser({id: originalMetadata.org_id});

      try {
        console.log('assetUploader', JSON.stringify(record));
        const assetUploader = new SvgUploader(s3File, srcKey, srcBucket);
        const mimeType = Mime.lookup(srcKey);
        if (!mimeType) {
          throw new Error('FileType not found.');
        }
        console.log('mimeType', mimeType);
       
        const { processedAsset, status } = await assetUploader.processUpload();
        if (status === 202 && processedAsset === undefined) {
          console.log('Larger SVG processing is queued for later processing on server');
          transaction.end();
          return;
        }
        if (!processedAsset) {
          throw new Error('Unable to process image from source:');
        }
        await handlerAsset(originalMetadata, { ...processedAsset, eTag });
      } catch (error: any) {
        console.error(error, error.message, 'Error...');
        const input = { srcKey, srcBucket, originalMetadata };
        SentryService.captureException(context, { error, input, action});
        const filename: string = fileNameFromS3Key(srcKey);

        const pusherChannel: string = getPusherChannel(originalMetadata);
        await PusherService.trigger(pusherChannel, 'GRAPHIC-uploaded', {
          asset: {
            eTag,
            filename,
            name: originalMetadata.name || getNameFromFile(filename),
            assetType: originalMetadata.asset_type,
          },
          status: {
            code: 415,
            message: error.message || 'Unable To Process Asset',
          },
        });
        transaction.end();
      }
    })
  );
});
