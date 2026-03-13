import { GeneratePageBody } from "@output/types";
import { Handler } from 'aws-lambda';
import { PageOutputGenerator } from "@output/generator/pageOutputGenerator";
import { SentryService } from '@shared/services/sentry';
import S3 from '@shared/services/s3';
import DesignApi from "@output/api/designApi";
/**
 * This lambda receives a single DesignPage (and a corresponding OutputMeta) from the current iteration of the Map state in the generate_output Step Function.
 * The DesignPage can contain either be represented by a complete DesignPage object, or an S3DesignPageData object referencing an S3 file we need to fetch.
 */
export const handler: Handler<GeneratePageBody, any> = SentryService.awsLambdaWrapHandler(async (event: any, context: any) => {
  console.log('Received Step Function payload event: ', JSON.stringify(event));
  if (!event.DesignPage || !event.OutputMeta) {
    throw new Error('Invalid input received - expected an object containing 1 DesignPage and 1 OutputMeta');
  }

  // Check if the designPage data is hosted on S3, and that we haven't yet fetched the data yet
  if (event.DesignPage.bucket && event.DesignPage.key && !event.DesignPage.pageSections) {
    try {
      // Replace the S3 placeholder data with the actual DesignPage data for use throughout the rest of the file generation process
      event.DesignPage = await S3.fetchDesignPageDataFromS3(event.DesignPage);
      console.log('DesignPage data fetched from S3', JSON.stringify(event.DesignPage));
    } catch (error) {
      console.error(`Error retrieving DesignPage data from S3 for page ${event.DesignPage.pageId}: `, error);
      return context.fail(error);
    }
  }

  if (!event.DesignPage.pageSections || event.DesignPage.pageSections.length === 0) {
    console.log(`DesignPage fetching from Design API ${event.DesignPage.designId} ${event.DesignPage.version} ${event.DesignPage.pageId}`);
    const designPageFromApi = await DesignApi.getDesignPage(event.DesignPage.designId, event.DesignPage.version, event.DesignPage.pageId);
    event.DesignPage = {
      ...event.DesignPage,
      pageSections: designPageFromApi.pageSections,
    };
    console.log('DesignPage data fetched from Design API', JSON.stringify(event.DesignPage));
  }
 
  const lambdaMaxRuntime = 120000; //2 min
  const timeoutThreshold = 200;
  const startTime = Date.now();
  const pageOutputGenerator = new PageOutputGenerator();

  try {
    const pageGenerationPromise = pageOutputGenerator.generateFileForPage(event as GeneratePageBody);
    const timeoutPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        clearTimeout(timeout);
        reject(new Error(`Lambda nearing timeout: ${context.getRemainingTimeInMillis()}ms remaining`));
      }, lambdaMaxRuntime - timeoutThreshold);
    });

    // Get result of whichever promise finishes first
    const resultFilePath = await Promise.race([pageGenerationPromise, timeoutPromise]);
    const runTime = Date.now() - startTime;
    const durationMbSeconds = Math.round(parseInt(context.memoryLimitInMB) * runTime) / 1000;
    console.log(`PageGeneration complete after ${durationMbSeconds}ms - ResultFilePath: `, resultFilePath);
    return {
      pageFilePath: resultFilePath,
      pageId: event.DesignPage.pageId,
      pageWidth: Number(event.DesignPage.pageWidth),
      pageHeight: Number(event.DesignPage.pageHeight),
    };
  } catch (error: any) {
    return context.fail(error);
  } finally {
    // await pageOutputGenerator.cleanup().catch(err => {
    //   console.error('Error during final cleanup:', err);
    // });
  }
});
