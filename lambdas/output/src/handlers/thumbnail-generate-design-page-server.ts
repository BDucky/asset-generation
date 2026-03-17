import { SQSEvent, Context, Handler } from "aws-lambda";
import { GenerateDesignPage } from "@output/types";
import { SentryService } from "@shared/services/sentry";
import DesignApi from "@output/api/designApi";
import GeneratorServerService from '@output/services/generator-server';

/**
 * This lambda calls the EC2 page generation server to generate the output file for a single design page.
 */
export const handler: Handler<SQSEvent, any> = SentryService.wrapHandler(async (event: SQSEvent, context: Context) => {
  console.log(JSON.stringify(event), 'event');
  const action = 'thumbnail-generate-design-page-server';
  const batchSize = 3;
  for (let i = 0; i < event.Records.length; i += batchSize) {
    const records = event.Records.slice(i, i + batchSize);
    await Promise.all(records.map(async (record) => {
      const input: GenerateDesignPage = JSON.parse(record.body);
      try {
        const resultFilePath = await GeneratorServerService.generateThumbPageByServer(input);
        await DesignApi.updateThumbDesignPage(input, resultFilePath);
      } catch (error) {
        console.error(`${action} Error:`, error);
        SentryService.captureException(context, { error, input, action });
        throw error;
      }
    }));
  }
});
