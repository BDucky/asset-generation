import { Context, Handler, SQSEvent } from 'aws-lambda';
import { GenerateThumbDesignPageInput } from '@corjl1-output/types';
import { SentryService } from '@shared/services/sentry';
import GeneratorServerService from '@corjl1-output/services/generator-server';
import OutputCorjl1Api from '@corjl1-output/api/outputCorjl1Api';

export const handler: Handler = SentryService.awsLambdaWrapHandler(async (event: SQSEvent, context: Context) => {
  console.log(JSON.stringify(event), 'event');
  const action = 'corjl1-thumbnail-design-page-server';
  const batchSize = 3;
  for (let i = 0; i < event.Records.length; i += batchSize) {
    const records = event.Records.slice(i, i + batchSize);
    await Promise.all(records.map(async (record) => {
      const transaction = SentryService.startTransaction(action);
      const input: GenerateThumbDesignPageInput = JSON.parse(record.body);
      try {
        const resultFilePath = await GeneratorServerService.generateThumbPageByServer(input);
        await OutputCorjl1Api.updateDesignThumb(input.corjl1DesignId, {
          resultFilePath,
          pageId: input.pageId,
          designOrderId: input.corjl1DesignOrderId,
          sourceOrderId: input.sourceOrderId,
        });
      } catch (error) {
        console.log(`${action} Error:`, error);
        const inputSentry = {
          designId: input.corjl1DesignId,
          pageId: input.pageId,
          orgId: input.corjl2OrgId,
        };
        SentryService.captureException(context, { error, input: inputSentry, action });
      } finally {
        transaction.finish();
      }
    }));
  }

  return context.succeed({ message: 'succeed', status: 1 });
});
