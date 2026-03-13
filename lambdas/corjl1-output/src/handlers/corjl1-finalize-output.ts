import { Handler, Context } from 'aws-lambda';
import { OutputFormat } from '@shared/API';
import { FinalizeOutput, FileAssemblerInput } from '@corjl1-output/types';
import { SentryService } from '@shared/services/sentry';
import { getDataByTitle } from '@corjl1-output/helpers/filename';
import { FileAssemblerCorjl1 } from '@corjl1-output/generator/fileAssemblerCorjl1';
import PusherService from '@shared/services/pusher';
import OutputApi from '@corjl1-output/api/outputApi';
import SQS from '@shared/services/sqs';

/**
 * This lambda receives an array of results from the Map state in the generate_output Step Function
 * Receives an event object containing all fields from OutputMeta, plus an ExecutionResults array
 * Calls FileAssembler and Pusher
 */
export const handler: Handler<FinalizeOutput, any> = SentryService.awsLambdaWrapHandler(async (event: FinalizeOutput, context: Context) => {
    console.log(`FinalizeOutput >>> EVENT: ${JSON.stringify(event)}`);
    const action = 'corjl1-finalize-output';
    const transaction = SentryService.startTransaction(action);
    try {
      let notifyEmail = event.notifyEmail ?? null;
      if (!notifyEmail) {
        const getOutput = await OutputApi.getOutput(event.outputId);
        console.log('FinalizeOutput >>> getOutput(): ', JSON.stringify(getOutput));
        if (getOutput && getOutput.notifyEmail) {
          notifyEmail = getOutput.notifyEmail;
        }
      }

      const isZipFile = notifyEmail && event.printPageMap.length > 1 && event.outputFormat !== OutputFormat.PDF;
      const { channel, keyCache, designName } = getDataByTitle(event.title);
      const assemblerInput: FileAssemblerInput = {
        designName,
        keyCache,
        designId: event.designId,
        executionResults: event.ExecutionResults,
        outputWidth: Number(event.outputWidth),
        outputHeight: Number(event.outputHeight),
        outputPixelsPerUnit: event.outputPixelsPerUnit,
        outputUnit: event.outputUnit,
        multiplePerPage: event.multiplePerPage,
        fitToEdge: event.fitToEdge,
        pageFormat: event.pageFormat,
        outputFormat: isZipFile ? OutputFormat.ZIP : event.outputFormat,
      };
      console.log(`FinalizeOutput >>> START: for designId ${event.designId}, fileAssemblerInput:`, JSON.stringify(assemblerInput));
      const resultFilePaths = await FileAssemblerCorjl1.assembleOutputFile(assemblerInput);
      console.log(`FinalizeOutput >>> END: for designId ${event.designId}, resultFilePaths: `, resultFilePaths);

      if (notifyEmail) {
        await sendMessageToEmail(notifyEmail, resultFilePaths[0]);
        return context.succeed({ message: 'Success' });
      }

      const pusherData = {
        design_id: event.designId,
        order_id: event.orderId,
        design_order_id: null,
        files_name: resultFilePaths,
        key_cache: keyCache,
      };

      console.log(`FinalizeOutput >>> START: Pusher for designId ${event.designId} with data: ${JSON.stringify(pusherData)}`);
      await PusherService.trigger(channel, 'download', { message: pusherData }).catch((error: any) => {
        console.error('FinalizeOutput >>> ERROR: occurred while calling Pusher.trigger(): ', error);
        return context.fail(error);
      });
      console.log(`FinalizeOutput >>> END: Pusher for designId ${event.designId} with data: ${JSON.stringify(pusherData)}`);
      transaction.end();
    } catch (error: any) {
      console.error('FinalizeOutput >>> ERROR: occurred during corjl1-finalize-output lambda execution: ', JSON.stringify(error));
      SentryService.captureException(context, { error, input: event, action });
      transaction.end();
      return context.fail(error);
    }
  }
);

const sendMessageToEmail = async (email: string, filePath: string) => {
  if (!process.env.DOMAIN_CORJL1_CALLBACK || !process.env.SQS_SENDGRID_MAILER) {
    throw new Error('Invalid input received....');
  }

  const downloadUrl = `${process.env.DOMAIN_CORJL1_CALLBACK}/api/design/download?file_path_name=${filePath}`;
  const queueMessage = {
    recipientEmail: email,
    templateName: 'download-notify',
    templateArgs: {
      shopName: email,
      downloadUrl,
    },
  };
  console.log(`FinalizeOutput >>> sendMessageToEmail() START: ${email} with Message: ${JSON.stringify(queueMessage)}`);
  const sqsResponse = await SQS.sendMessage(process.env.SQS_SENDGRID_MAILER, queueMessage);
  console.log(`FinalizeOutput >>> sendMessageToEmail() END: ${email} with sqsResponse: ${JSON.stringify(sqsResponse)}`);
  return sqsResponse;
};
