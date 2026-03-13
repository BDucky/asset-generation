import { S3Event, Context } from "aws-lambda";
import { SentryService } from "@shared/services/sentry";
if (process.env && process.env.AWS_EXECUTION_ENV) {
  process.env.FONTCONFIG_PATH = '/opt/lib/etc/fonts';
}

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {
  console.log('Event', JSON.stringify(event));
  context.succeed('success');
});
