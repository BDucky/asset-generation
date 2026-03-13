import { Context } from 'aws-lambda';
import { FinalizeOutput } from '@corjl1-output/types';
import { SentryService } from '@shared/services/sentry';
import { getDataByTitle } from '@corjl1-output/helpers/filename';
import SQS from '@shared/services/sqs';
import OutputApi from '@corjl1-output/api/outputApi';
import OrganizationApi from '@shared/api/organizationApi';

const QueueUrl = process.env.SQS_SENDGRID_MAILER ?? 'https://sqs.us-west-2.amazonaws.com/295316348216/corjl-sendgrid-mailer'; //note that this env var is currently pointed to Corjl1SendgridMailer. can we use the regular 2.0 sendgridMailer instead? it is working this way

export const handler = SentryService.awsLambdaWrapHandler(async (event: FinalizeOutput, context: Context) => {
  console.log('Received event: ', JSON.stringify(event));
  const action = 'corjl1-send-failure-email';
  const transaction = SentryService.startTransaction(action);

  try {
    let recipientEmail = event.notifyEmail ?? null;
    if (!recipientEmail) {
      const getOutput = await OutputApi.getOutput(event.outputId);
      console.log('FinalizeOutput >>> getOutput(): ', JSON.stringify(getOutput));
      if (getOutput && getOutput.notifyEmail) {
        recipientEmail = getOutput.notifyEmail;
      }
    }

    if (!recipientEmail && event.orgId) {
      const isDesigner = event.orgId.startsWith('GD');
      if (isDesigner) {
        console.log('Skip email: GD organization design send failure email');
        transaction.finish();
        return context.succeed({ message: 'No email sent for GD design send failure email' });
      }

      const orgInfo = await OrganizationApi.getOrganization(event.orgId);
      console.log('FinalizeOutput >>> getOrganization(): ', JSON.stringify(orgInfo));
      if (orgInfo && orgInfo.contactEmail) {
        recipientEmail = orgInfo.contactEmail;
      }
    }

    if (!recipientEmail) {
      console.error('Unable to send download failure notification email - no contact email found for org');
      return context.succeed({ message: 'No email sent' });
    }

    const { designName } = getDataByTitle(event.title);
    const queueMessage = {
      recipientEmail,
      templateName: 'download-failure-notify',
      templateArgs: {
        designName: designName,
      },
    };

    console.log('Sending message to SQS sendgrid-mailer queue: ', queueMessage);
    const sqsResponse = await SQS.sendMessage(QueueUrl, queueMessage);
    if (!sqsResponse) {
      console.error('Failed to send message to sendgrid-mailer queue. Download failure notification email will not be sent.');
    } else {
      console.log('Received response from SQS: ', sqsResponse);
    }
    return context.succeed({ message: 'Success' });
  } catch (error: any) {
    const inputSentry = {
      designId: event.designId,
      orgId: event.orgId,
      outputId: event.outputId,
      pageFormat: event.pageFormat,
      outputFormat: event.outputFormat,
      printPageMap: JSON.stringify(event.printPageMap),
    };
    SentryService.captureException(context, { error, input: inputSentry, action });
    console.error('Error occurred during send-download-failure-email lambda execution: ', error);
    return context.fail(error);
  } finally {
    transaction.finish();
  }
});
