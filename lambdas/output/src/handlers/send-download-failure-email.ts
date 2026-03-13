import { Context } from "aws-lambda";
import OutputApi from "@output/api/outputApi";
import OrganizationApi from "@shared/api/organizationApi";
import SQS from '@shared/services/sqs';
import { SentryService } from '@shared/services/sentry';

/**
 * This lambda is called when the MapState or FinalizeOutput lambda fails for any reason, so we can send a download failed notification email to the user.
 */
const QueueUrl = process.env.SQS_SENDGRID_MAILER ?? 'https://sqs.us-west-2.amazonaws.com/295316348216/corjl-sendgrid-mailer';

export const handler = SentryService.awsLambdaWrapHandler(async (event: any, context: Context) => {
  console.log('Received event: ', JSON.stringify(event));
  const action = 'send-download-failure-email';
  const transaction = SentryService.startTransaction(action);
  const outputMeta = event.OutputMeta ?? event;
  if (!outputMeta) {
    throw new Error('No OutputMeta found in event');
  }

  try {
    let recipientEmail = await OutputApi.getNotifyEmail(outputMeta.outputId, outputMeta.notifyEmail);
    if (!recipientEmail) {
      const isDesigner = outputMeta.orgId.startsWith('GD');
      if (isDesigner) {
        console.log('Skip email: GD organization design send failure email');
        transaction.finish();
        return context.succeed({ message: 'No email sent for GD design send failure email' });
      }

      const org = await OrganizationApi.getOrganization(outputMeta.orgId);
      if (!org?.contactEmail) {
        console.error('Unable to send download failure notification email - no contact email found for org');
        return context.succeed({ message: "No email sent" });
      }

      recipientEmail = org.contactEmail;
    }

    const queueMessage = {
      recipientEmail: recipientEmail,
      templateName: 'download-failure-notify',
      templateArgs: {
        designName: outputMeta.title,
      }
    }
    console.log('Sending message to SQS sendgrid-mailer queue: ', queueMessage);
    const sqsResponse = await SQS.sendMessage(QueueUrl, queueMessage);
    if (!sqsResponse) {
      console.error('Failed to send message to sendgrid-mailer queue. Download failure notification email will not be sent.');
    } else {
      console.log('Received response from SQS: ', sqsResponse);
    }

    transaction.finish();
    return context.succeed({ message: "Success" });
  } 
  catch (error: any) {
    const inputSentry = {
      designId: outputMeta.designId,
      designVersion: event.version,
      outputId: outputMeta.outputId,
      pageFormat: outputMeta.pageFormat,
      outputFormat: outputMeta.outputFormat,
    }
    SentryService.captureException(context, { error, input: inputSentry, action });
    transaction.finish();
    console.error('Error occurred during send-download-failure-email lambda execution: ', error);
    return context.fail(error);
  }
});
