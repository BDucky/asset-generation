import Mime from 'mime-types';
import { Context, S3Event, S3EventRecord } from 'aws-lambda';
import S3Service from '@shared/services/s3';
import { SentryService } from '@shared/services/sentry';
import { ZipUploader } from '@zip/uploaders/zipUploader';

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {
  console.log('Event', JSON.stringify(event));

  const promises = event.Records.map(async (record: S3EventRecord) => {
    const s3Key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
    const s3Bucket = record.s3.bucket.name;
    const s3File = await S3Service.get(s3Key, s3Bucket);

    const originalMetadata = s3File.Metadata;
    console.log(originalMetadata, 'originalMetadata...');

    const action = `zip upload handler for ${s3Bucket}:${s3Key}`;
    const transaction = SentryService.startTransaction(action);
    SentryService.setUser({ id: `${originalMetadata?.org_id}` });

    try {
      const mimeType = Mime.lookup(s3Key);
      if (mimeType !== 'application/zip') {
        throw new Error('FileType not found.');
      }
      const filePath = s3Key.substring(0, s3Key.lastIndexOf('/') + 1);
      const filesUpload = await ZipUploader.processZip(
        s3Bucket,
        s3File,
        filePath
      );
      console.log('zip upload files...', JSON.stringify(filesUpload));
      transaction.finish();
    } catch (error) {
      console.error(error, 'Error...');
      SentryService.captureException(context, { error, action, input: { s3Key, s3Bucket, originalMetadata } });
      transaction.finish();
    }
  });
  await Promise.all(promises);
});
