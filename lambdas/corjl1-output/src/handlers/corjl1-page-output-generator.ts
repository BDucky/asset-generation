import { Handler, Context } from 'aws-lambda';
import { GeneratePageBody } from '@corjl1-output/types';
import { SentryService } from '@shared/services/sentry';
import { PageOutputGeneratorCorjl1 } from '@corjl1-output/generator/pageOutputGeneratorCorjl1';

/**
 * Generates the file output for a single page of a Corjl 1.0 design download.
 */
export const handler: Handler<GeneratePageBody, any> = SentryService.awsLambdaWrapHandler(async (event: GeneratePageBody, context: Context) => {
  console.log(`GeneratePage >>> EVENT: ${JSON.stringify(event)}`);
  const pageOutputGeneratorCorjl1 = new PageOutputGeneratorCorjl1();
  try {
    console.log(`GeneratePage >>> START: Page: ${event.CurrentPage.pageId}`);
    const resultFilePath = await pageOutputGeneratorCorjl1.generateFileForPage(event);
    console.log(`GeneratePage >>> END: Page: ${event.CurrentPage.pageId} FilePath: ${resultFilePath}`);
    return {
      pageFilePath: resultFilePath,
      pageId: event.CurrentPage.pageId,
    };
  } catch (error: any) {
    console.log(`GeneratePage >>> ERROR: ${JSON.stringify(error)}`);
    return context.fail(error);
  } finally {
    await pageOutputGeneratorCorjl1.cleanup().catch((err: any) => {
      console.error('Error during final cleanup:', err);
    });
  }
});
