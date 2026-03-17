import { SQSEvent, Context } from "aws-lambda";
import { GenerateDesignPage } from "@output/types";
import { SentryService } from '@shared/services/sentry';
import { ThumbPageOutputGenerator } from "@output/generator/thumbPageOutputGenerator";
import DesignApi from "@output/api/designApi";

export const handler = SentryService.wrapHandler(async (event: SQSEvent, context: Context) => {
  console.log(JSON.stringify(event), 'event');
  const action = 'thumbnail-design-page-generator';
  const thumbPageOutputGenerator = new ThumbPageOutputGenerator();
  const batchSize = 3;
  for (let i = 0; i < event.Records.length; i += batchSize) {
    const records = event.Records.slice(i, i + batchSize);
    await Promise.all(records.map(async (record) => {
      const input: GenerateDesignPage = JSON.parse(record.body);
      try {
        const resultFilePath = await thumbPageOutputGenerator.createPageThumbnail(input);
        await DesignApi.updateThumbDesignPage(input, resultFilePath);
      } catch (error) {
        console.error(`${action} Error:`, error);
        SentryService.captureException(context, { error, input, action });
        throw new Error(error as any);
      } finally {
        await thumbPageOutputGenerator.cleanup().catch(err => {
          console.error('Error during final cleanup:', err);
        });
      }
    }));
  }
});
