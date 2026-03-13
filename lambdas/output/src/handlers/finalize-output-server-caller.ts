import { OutputStatus } from '@shared/API';
import { FinalizeEvent } from "@output/types";
import { Handler, Context } from 'aws-lambda';
import { SentryService } from "@shared/services/sentry";
import { OrderService } from '@output/services/orderService';
import GeneratorServerService from '@output/services/generator-server';
import OutputApi from "@output/api/outputApi";
import PusherService from '@shared/services/pusher';

/**
 * This lambda calls the EC2 page generation server to generate the output file for a single design page.
 */
export const handler: Handler<any, any> = SentryService.awsLambdaWrapHandler(async (event: FinalizeEvent, context: Context) => {
  console.log('Received event: ', JSON.stringify(event));
  const action = 'finalize-output-server-caller';
  const transaction = SentryService.startTransaction(action);

  try {
    const startTime = Date.now();
    const memoryLimitInMB = context.memoryLimitInMB;
    const output = await OutputApi.getOutput(event.outputId);
    console.log('FinalizeOutput:', JSON.stringify(output));
    if (!output) {
      throw new Error('Output not found');
    }

    if (output.status === OutputStatus.CANCELED) {
      return { message: 'Output canceled' };
    }

    if (!event.notifyEmail) {
      event.notifyEmail = output.notifyEmail;
    }

    const generatorResult = await GeneratorServerService.generateFinalizeOutputByServer(event);
    const resultFilePaths = generatorResult.resultFilePaths;
    const printPageMap = generatorResult.printPageMap;
    console.log(resultFilePaths, 'resultFilePaths');

    const assembleRunTime = Date.now() - startTime;
    const durationMbSeconds = Math.round((parseInt(memoryLimitInMB) * assembleRunTime) / 1000);

    console.log('Calling OutputAPI.updateOutput() for outputId ' + event.outputId);
    const updateOutputPromise = OutputApi.updateOutput({
      outputId: event.outputId,
      status: OutputStatus.GENERATED,
      durationMbSeconds,
      outputUrl: resultFilePaths[0],
    });

    const updateOrderDesignPromise = OrderService.updateOrderDesign(event.orgId, event.designId, event.orderId);
    const [updateOutputResponse, updateOrderDesignResponse] = await Promise.all([
      updateOutputPromise,
      updateOrderDesignPromise,
    ]);
    const pusherData = { files: resultFilePaths, status: 'success', ...updateOrderDesignResponse ?? {} };

    console.log('Received response from OutputAPI.updateOutput(): ', updateOutputResponse);
    console.log(`Calling Pusher for outputId with data: ${event.orgId} ${event.outputId}`, pusherData);
    const result = await PusherService.trigger(event.orgId, event.outputId, pusherData);
    console.log('Got result from Pusher: ', JSON.stringify(result));

    await OutputApi.sendNotifyEmail(event, resultFilePaths, updateOutputResponse?.notifyEmail);

    const runTime = Date.now() - startTime;
    console.log(`Got result from server after approx ${runTime}ms: ${ resultFilePaths }`);
    transaction.end();
    return { message: 'Success', resultFilePaths, printPageMap };
  } catch (error: any) {
    SentryService.captureException(context, { error, input: event, action });
    transaction.end();
    console.error('Error occurred during finalize-output-server-caller lambda execution: ', error);
    return context.fail(error);
  }
});
