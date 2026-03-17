import * as Sentry from "@sentry/serverless";
import { Context,  } from 'aws-lambda';

const sentryConfig = {
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || "0"),
  profilesSampleReate: parseFloat(process.env.SENTRY_PROFILES_SAMPLE_RATE || "0"),
  environment: process.env.SENTRY_ENVIRONMENT,
  enabled: process.env.SENTRY_ENABLED === 'true',
};

// Sentry.AWSLambda.init(sentryConfig);


export class SentryService {

  public static awsLambdaWrapHandler<T>(fn: (event: T, context: Context) => Promise<any>) {
    return Sentry.AWSLambda.wrapHandler(fn);
  }

  /**
   * Alias for awsLambdaWrapHandler — used by feature branch handlers
   */
  public static wrapHandler<TEvent = any, TResult = any>(
    fn: (event: TEvent, context: Context) => Promise<TResult>
  ) {
    return SentryService.awsLambdaWrapHandler(fn);
  }

  public static startTransaction(name: string) {
    // const transaction = Sentry.startTransaction({ name });
    return {
      end: () => {
        console.log('Transaction end...');
      },
      finish: () => {
        console.log('Transaction finish...');
      }
    };
  }

  public static setUser(params: Record<string, string | number | boolean>) {
    // Sentry.setUser(params);
  }

  public static captureException(context: Context | undefined, input: {
    error: any,
    input: any,
    action: string,
  }) {
    // Sentry.captureException(input.error, {
    //   tags: {
    //     arn: context?.invokedFunctionArn,
    //     time_left: context?.getRemainingTimeInMillis(),
    //     action: input.action,
    //   },
    //   extra: {
    //     input: input.input,
    //   }
    // });
  }

  public static addContext(key: string, value: any) {
    Sentry.setContext(key, value);
  }
}

export default SentryService;
