import * as AWS from 'aws-sdk';

export default class SQS {
  public static async sendMessage<T>(QueueUrl?: string, body?: T) {
    console.log('Sending SQSMessage: ' + JSON.stringify(body), QueueUrl);
    if(QueueUrl && body) {
      try {
        const sqs = new AWS.SQS({ apiVersion: "2012-11-05" });
        const params = {
          QueueUrl,
          MessageBody: JSON.stringify(body),
        };
        const res = await sqs.sendMessage(params).promise();
        return res;
      } catch (error) {
        console.error(error);
      }
    }
  }

  public static async receiveMessage(params: { QueueUrl: string, MaxNumberOfMessages: number }) {
    try {
      const sqs = new AWS.SQS({ apiVersion: "2012-11-05" });
      const res = await sqs.receiveMessage(params).promise();
      return res.Messages ?? [];
    } catch (error) {
      console.error(error, 'receiveMessage');
      return [];
    }
  }

  public static async deleteMessage(params: { QueueUrl: string, ReceiptHandle: string }) {
    try {
      console.log('deleteMessage: ', params.ReceiptHandle);
      const sqs = new AWS.SQS({ apiVersion: "2012-11-05" });
      const res = await sqs.deleteMessage(params).promise();
      return res;
    } catch (error) {
      console.error(error, 'deleteMessage');
    }
  }

  public static async deleteMessageBatch(params: AWS.SQS.Types.DeleteMessageBatchRequest) {
    try {
      const sqs = new AWS.SQS({ apiVersion: "2012-11-05" });
      const res = await sqs.deleteMessageBatch(params).promise();
      console.log("deleteMessageBatch success", JSON.stringify(res));
      return res;
    } catch (error) {
      console.error(error, 'deleteMessageBatch');
    }
  }
}