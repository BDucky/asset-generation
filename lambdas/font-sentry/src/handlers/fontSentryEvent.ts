import { S3Event } from 'aws-lambda';
import * as Sentry from '@sentry/serverless';
import { SentryService } from '@shared/services/sentry';

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event) => {
  console.log('Event', JSON.stringify(event));

  await Promise.all(
    event.Records.map(async (record: Record<string, any>) => {
      console.log('record', record.body);
      const { error, extraData, tags } = JSON.parse(record.body || '{}');
      Sentry.captureMessage(error, { extra: extraData, tags, level: 'error' });
    })
  );
});
