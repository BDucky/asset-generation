import { SQSEvent, Context } from 'aws-lambda';
import { GenerateThumbDesignPageInput } from '@corjl1-output/types';
import { SentryService } from '@shared/services/sentry';
import { ThumbPageOutputGeneratorCorjl1 } from '@corjl1-output/generator/thumbPageOutputGeneratorCorjl1';
import S3Service from '@shared/services/s3';
import OutputCorjl1Api from '@corjl1-output/api/outputCorjl1Api';

export const handler = SentryService.wrapHandler(async (event: SQSEvent, context: Context) => {
  console.log(JSON.stringify(event), 'event');
  const action = 'corjl1-thumbnail-design-page-generator';
  const thumbPageOutputGeneratorCorjl1 = new ThumbPageOutputGeneratorCorjl1();
  const batchSize = 3;
  for (let i = 0; i < event.Records.length; i += batchSize) {
    const records = event.Records.slice(i, i + batchSize);
    await Promise.all(records.map(async (record) => {
      const input: GenerateThumbDesignPageInput = JSON.parse(record.body);
      try {
        const filePathExists = await S3Service.exists(input.filePath);
        console.log('Check FilePath Exists:', filePathExists);
        if (!filePathExists) {
          return;
        }

        const resultFilePath = await thumbPageOutputGeneratorCorjl1.createCorjl1DesignPageThumbnail(input);
        await OutputCorjl1Api.updateDesignThumb(input.corjl1DesignId, {
          resultFilePath,
          pageId: input.pageId,
          designOrderId: input.corjl1DesignOrderId,
          sourceOrderId: input.sourceOrderId,
        });
      } catch (error) {
        console.error(`${action} Error:`, error);
        SentryService.captureException(context, { error, input, action });
        throw new Error(error as any);
      } finally {
        await thumbPageOutputGeneratorCorjl1.cleanup().catch((error) => {
          console.error(`${action} Error cleanup:`, error);
        });
      }
    }));
  }
});
