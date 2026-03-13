import { Handler, Context } from 'aws-lambda';
// import { PageFormat } from '@shared/API';
import { GeneratePageBody } from '@corjl1-output/types';
import { SentryService } from '@shared/services/sentry';
import GeneratorServerService from '@corjl1-output/services/generator-server';

/**
 * This lambda is called if the standard corjl1-page-output-generator lambda fails 2x to generate a page.
 * It calls the EC2 page generation server with more resources to hopefully handle the download better than the lambda.
 */
export const handler: Handler<GeneratePageBody, any> = SentryService.awsLambdaWrapHandler(async (event: GeneratePageBody, context: Context) => {
  console.log(`GeneratePageServer >>> EVENT: ${JSON.stringify(event)}`);
  if (!event.CurrentPage || !event.OutputMeta) {
    throw new Error(`Error Invalid Input: ${JSON.stringify(event)}`);
  }
  const action = 'corjl1-page-server-caller';
  const transaction = SentryService.startTransaction(action);
  try {
    // if (event.OutputMeta.pageFormat === PageFormat.SVG) {
    //   transaction.end();
    //   return context.fail('Lambda callback corjl1-page-output-generator to download SVG.');
    // }

    console.log(`GeneratePageServer >>> START: Page: ${event.CurrentPage.pageId}`);
    const resultFilePath = await GeneratorServerService.generatePageByServer(event);
    console.log(`GeneratePageServer >>> END: Page: ${event.CurrentPage.pageId} FilePath: ${resultFilePath}`);
    transaction.end();
    return {
      pageFilePath: resultFilePath,
      pageId: event.CurrentPage.pageId,
    };
  } catch (error: any) {
    console.error(`GeneratePage >>> ERROR`, error);
    SentryService.captureException(context, { error, input: event, action });
    transaction.end();
    return context.fail(error);
  }
});
