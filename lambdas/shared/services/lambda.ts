import * as AWS from 'aws-sdk';

export default class LambdaService {
  public static getLambda() {
    const lambda = new AWS.Lambda({
      apiVersion: 'latest',
      accessKeyId: process.env.S3_AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_AWS_SECRET_ACCESS_KEY,
      region: 'us-west-2'
    });
    return lambda;
  }

  public static async invoke(functionName: string, payload: AWS.Lambda._Blob, invocationType: AWS.Lambda.InvocationType = 'RequestResponse') {
    const params: AWS.Lambda.Types.InvocationRequest = {
      FunctionName: functionName,
      InvocationType: invocationType,
      Payload: payload,
    };
    try {
      const lambda = this.getLambda();
      const response = await lambda.invoke(params).promise();
      if (response.StatusCode !== 200) {
        throw new Error(`${response}`);
      }
      const result = JSON.parse(response.Payload as string);
      return result;
    } catch (error) {
      throw new Error(`${error}`);
    }
  }
}
