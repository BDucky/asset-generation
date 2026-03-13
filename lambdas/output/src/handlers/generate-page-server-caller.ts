import { GeneratePageBody } from "@output/types";
import { Handler } from 'aws-lambda';
import { SentryService } from "@shared/services/sentry";
import GeneratorServerService from '@output/services/generator-server';
import S3 from '@shared/services/s3';

/**
 * This lambda calls the EC2 page generation server to generate the output file for a single design page.
 */
export const handler: Handler<GeneratePageBody, any> = SentryService.awsLambdaWrapHandler(async (event: any, context: any) => {
  console.log('Received event 999: ', JSON.stringify(event));
  if (!event.DesignPage || !event.OutputMeta) {
    throw new Error('Invalid input received - expected an object containing 1 DesignPage and 1 OutputMeta, but received: ' + JSON.stringify(event));
  }

  const action = 'generate-page-server-caller';
  const transaction = SentryService.startTransaction(action);
  
  // Check if the designPage data is hosted on S3, and that we haven't yet fetched the data yet
  if (event.DesignPage.bucket && event.DesignPage.key && !event.DesignPage.pageSections) {
    console.log('DesignPage contains data on S3. Starting fetch process');
    try {
      // Replace the S3 placeholder data with the actual DesignPage data for use throughout the rest of the file generation process
      event.DesignPage = await S3.fetchDesignPageDataFromS3(event.DesignPage);
    } catch (error) {
      console.error(`Error retrieving DesignPage data from S3 for page ${event.DesignPage.pageId}: `, error);
      return context.fail(error);
    }
  } else {
    console.log('Skipping S3 fetch, using event data as-is');
  }

  try {
    const startTime = Date.now();  
    const resultFilePath = await GeneratorServerService.generatePageByServer(event);
    const runTime = Date.now() - startTime;

    console.log(`Got result from server after approx ${runTime}ms: ${resultFilePath}`);
    transaction.end();
    // Formatting these results to look like the page-output-generator-step-function lambda's results,
    // so finalize-output doesn't have to care where the results came from
    return {
      pageFilePath: resultFilePath,
      pageId: event.DesignPage.pageId,
    };

  } catch (error: any) {
    const input = {
      designId: event.DesignPage.designId,
      designVersion: event.DesignPage.version,
      outputId: event.OutputMeta.outputId,
      outputHeight: event.OutputMeta.outputHeight,
      outputWidth: event.OutputMeta.outputHeight,
      outputUnit: event.OutputMeta.outputUnit,
      outputPixelsPerUnit: event.OutputMeta.outputPixelsPerUnit,
      pageFormat: event.OutputMeta.pageFormat,
      outputFormat: event.OutputMeta.outputFormat,
      printPageMap: JSON.stringify(event.OutputMeta.printPageMap),
    };
    SentryService.captureException(context, { error, input, action });
    transaction.end();

    console.error('Error occurred during generate-page-server-caller lambda execution: ', error);
    return context.fail(error);
  }
});
