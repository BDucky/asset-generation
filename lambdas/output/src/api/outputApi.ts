import {
  GetOutputQuery,
  GetOutputQueryVariables,
  UpdateOutputInput,
  UpdateOutputMutation,
} from '@shared/API';
import {
  getOutput, getOutputNotifyEmail, getOutputForFinalize
} from "@output/api/graphql/queries/output";
import {
  updateOutput,
} from "@output/api/graphql/mutations/output";
import BaseGraphqlApi from '@shared/api/baseGraphqlApi';
import OrganizationApi from "@shared/api/organizationApi";
import SqsService from '@shared/services/sqs';

const SENDGRID_SQS_URL = process.env.SQS_SENDGRID_MAILER ?? 'https://sqs.us-west-2.amazonaws.com/295316348216/corjl-sendgrid-mailer';
const CORJL_ENV_DOMAIN = process.env.CORJL_ENV_DOMAIN ?? 'https://www.corjl.com';

export default class OutputApi {
  public static async getOutput(outputId: string) {
    const variables: GetOutputQueryVariables = { outputId }
    const res = await BaseGraphqlApi.get<GetOutputQuery>(getOutput, variables);
    return res.data.getOutput;
  }

  // Gets only the notifyEmail and outputId fields from the Output record
  public static async getOutputNotifyEmail(outputId: string) {
    const variables: GetOutputQueryVariables = { outputId }
    const res = await BaseGraphqlApi.get<GetOutputQuery>(getOutputNotifyEmail, variables);
    return res.data.getOutput;
  }

  // Gets minimal fields needed for finalize-output (avoids durationMbSeconds null issue)
  public static async getOutputForFinalize(outputId: string) {
    const variables: GetOutputQueryVariables = { outputId }
    const res = await BaseGraphqlApi.get<GetOutputQuery>(getOutputForFinalize, variables);
    return res.data.getOutput;
  }

  public static async updateOutput(input: UpdateOutputInput) {
    const res = await BaseGraphqlApi.put<UpdateOutputMutation>(updateOutput, { input });
    return res.data.updateOutput;
  }

  public static async getNotifyEmail(outputId: string, notifyEmail?: string | null): Promise<string | null | undefined> {
    if (notifyEmail) {
      console.log('GetNotifyEmail: using provided notifyEmail: ', notifyEmail);
      return notifyEmail;
    }

    const output = await this.getOutputNotifyEmail(outputId);
    if (output && output.notifyEmail) {
      console.log('GetNotifyEmail: got notifyEmail result from output: ', output.notifyEmail);
      return output.notifyEmail;
    }
    
    console.log('GetNotifyEmail: No notify email found for output ', outputId);
    return undefined;
  }

  public static async sendNotifyEmail(event: any, resultFilePaths: string[], inputNotifyEmail?: string | null) {
    const notifyEmail = await OutputApi.getNotifyEmail(event.outputId, inputNotifyEmail);
    // Send SQS event to send a notification email if an email address was provided
    // If the user entered their email into the Download Notify modal, it'll be persisted via UpdateOutput API.
    // Is there ever a case when the event data will contain notifyEmail anymore?
    if (notifyEmail) {
      const downloadUrl = `${CORJL_ENV_DOMAIN}/${resultFilePaths[0]}`;
      console.log('downloadUrl', downloadUrl, 'resultFilePaths', resultFilePaths);
      // Fetch organization details for the shop name - required for download notification email
      const org = await OrganizationApi.getOrganization(event.orgId);
      const queueMessage = {
        recipientEmail: notifyEmail,
        templateName: 'download-notify',
        templateArgs: {
          shopName: org?.name,
          downloadUrl,
        }
      }

      const sqsResponse = await SqsService.sendMessage(SENDGRID_SQS_URL, queueMessage);
      if (!sqsResponse) {
        console.error('Failed to send message to sendgrid-mailer queue. Download notification email will not be sent.');
      }

      return resultFilePaths;
    }
  }
}
