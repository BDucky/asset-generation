import * as fs from 'fs';
import * as path from 'path';
import { Context } from 'aws-lambda';
import { FinalizeEvent } from '@output/types';
import { SentryService } from '@shared/services/sentry';
import { OutputProcess, OutputStatus } from '@shared/API';
import OutputApi from '@output/api/outputApi';
import PusherService from '@shared/services/pusher';
import S3 from '@shared/services/s3';
import { FinalizeOutputGenerator }  from '@output/generator/finalizeOutputGenerator';

/**
 * This lambda receives an array of results from the Map state in the generate_output Step Function
 * Receives an event object containing all fields from OutputMeta, plus an ExecutionResults array
 * Calls FileAssembler if necessary, then either Pusher (for downloads) or Alexander's (for print orders).
 * Finally, OutputAPI.updateOutput() is called to set the status of the OutputMeta
 */
export const handler = SentryService.awsLambdaWrapHandler(async (event: FinalizeEvent, context: Context) => {
  const action = 'finalize-output';
  try {
    let assembleRunTime = 0;
    const memoryLimitInMB = context.memoryLimitInMB;
    // if (!event.notifyEmail) {
    //   event.notifyEmail = await OutputApi.getNotifyEmail(event.outputId);
    // }
    const generatorResult = await FinalizeOutputGenerator.generator(event);
    const resultFilePaths = generatorResult.resultFilePaths;
    const printPageMap = generatorResult.printPageMap;
    console.log('FinalizeOutputGenerator: got resultFilePaths = ', resultFilePaths);

    const startTime = Date.now();
    assembleRunTime = Date.now() - startTime;
    const durationMbSeconds = Math.round((parseInt(memoryLimitInMB) * assembleRunTime) / 1000);

    console.log('resultFilePaths', resultFilePaths);
    // LOCAL TEST: Download result files to local output/ folder for review
    const outputDir = path.resolve(__dirname, '../../../../output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    for (const filePath of resultFilePaths) {
      const buffer = await S3.getBufferFile(filePath);
      const filename = path.basename(filePath);
      const localPath = path.join(outputDir, filename);
      fs.writeFileSync(localPath, buffer);
      console.log(`LOCAL TEST: Downloaded ${filename} to ${localPath}`);
    }
    return { message: 'Success', resultFilePaths, printPageMap };

    // console.log('Calling OutputAPI.updateOutput() for outputId ' + event.outputId);
    // const updateOutputResponse = await OutputApi.updateOutput({
    //   outputId: event.outputId,
    //   status: OutputStatus.GENERATED,
    //   durationMbSeconds,
    //   outputUrl: resultFilePaths[0],
    // });
    // console.log('Received response from OutputAPI.updateOutput(): ', updateOutputResponse);
    //
    // const pusherData = { files: resultFilePaths, status: 'success' };
    // console.log(`Calling Pusher for outputId with data: ${event.orgId} ${event.outputId}`, pusherData);
    // const result = await PusherService.trigger(event.orgId, event.outputId, pusherData);
    // console.log('Got result from Pusher: ', JSON.stringify(result));
    //
    // await OutputApi.sendNotifyEmail(event, resultFilePaths, updateOutputResponse?.notifyEmail);
    //
    // return { message: 'Success', resultFilePaths, printPageMap };
  } 
  catch (error: any) {
    const input = {
      designId: event.designId,
      designVersion: event.version,
      outputId: event.outputId,
      pageFormat: event.pageFormat,
      outputFormat: event.outputFormat,
      process: event.process,
    };
    SentryService.captureException(context, { error, input, action });

    console.error('Error occurred during finalize-output lambda execution: ', error);
    throw error;
  }
});
