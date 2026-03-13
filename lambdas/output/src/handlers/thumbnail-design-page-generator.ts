import { SQSEvent } from "aws-lambda";
import { GenerateDesignPage } from "@output/types";
import { SentryService } from '@shared/services/sentry';
import { ThumbPageOutputGenerator } from "@output/generator/thumbPageOutputGenerator";
import DesignApi from "@output/api/designApi";

export const handler = SentryService.awsLambdaWrapHandler(async (event: SQSEvent) => {
  console.log(JSON.stringify(event), 'event');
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
        throw new Error(error as any);
      } finally {
        await thumbPageOutputGenerator.cleanup().catch(err => {
          console.error('Error during final cleanup:', err);
        });
      }
    }));
  }
});
