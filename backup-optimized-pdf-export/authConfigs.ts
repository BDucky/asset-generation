/* eslint-disable @typescript-eslint/no-empty-function */
import { Amplify, fetchAuthSession } from '@aws-amplify/core';
import { Context } from 'aws-lambda';
import { signIn } from '@aws-amplify/auth';

const awsconfigDev = {
  aws_project_region: 'us-west-2',
  API: {
    aws_appsync_graphqlEndpoint: 'https://3ldknosqibgkpmdfsvgwdudwo4.appsync-api.us-west-2.amazonaws.com/graphql',
    aws_appsync_region: 'us-west-2',
    aws_api_gateway_restEndpoint: 'update me from external api',
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    endpoints: [
      {
        name: 'ExternalAPI',
        endpoint: 'https://lisw5b4d55.execute-api.us-west-2.amazonaws.com/Prod',
      },
    ],
  },
  Auth: {
    identityPoolId: 'us-west-2:b0eb66a5-39f4-4b5a-9f44-e928a7720532',
    region: 'us-west-2',
    userPoolId: 'us-west-2_E6wUbCkj9',
    userPoolWebClientId: '5cu7fdh7uvnfd25nvp1r4c1la4',
  },
  aws_content_delivery_bucket: 'corjl-website-content-dev.s3.amazonaws.com',
  aws_content_delivery_bucket_region: 'corjl-website-content-dev.s3.amazonaws.com',
  aws_content_delivery_url: 'djheinwb7z7fj.cloudfront.net',
  base_url: 'https://dev.korjl.com',
  sentry_dsn: 'none',
  external_api: 'https://lisw5b4d55.execute-api.us-west-2.amazonaws.com/Prod',
  aws_user_files_s3_bucket: 'corjl-sandbox-user-asset-storage-bucket',
};

export default class ConfigService {
  public static async graphqlHeaders() {
    const session = await fetchAuthSession();
    return {
      Authorization: session.tokens?.idToken?.toString() || '',
    };
  }

  public static async login() {
    try {
      await signIn({ username: 'phon@rowboatsoftware.com', password: '231097Pp!' });
      console.log('Successfully logged in user');
    } catch (error) {
      console.log('Logged...');
    }
    return true;
  }

  public static async currentCredentials() {
    const session = await fetchAuthSession();
    return session.credentials;
  }

  public static formatRecords(object: any) {
    return {
      Records: [
        {
          messageId: '391b4c51-bcf9-425e-8fc0-e78d2c595ca2',
          body: JSON.stringify(object),
        },
      ],
    } as any;
  }

  public static getHandlerEvent(input: any) {
    return {
      event: this.formatRecords(input),
      context: {
        succeed: () => {},
        getRemainingTimeInMillis: () => {},
        invokedFunctionArn: '',
      } as unknown as Context,
      callback: () => {},
    } as any;
  }

  public static context() {
    return {
      succeed: () => {},
      getRemainingTimeInMillis: () => {},
      invokedFunctionArn: '',
    } as unknown as Context;
  }

  private static awsDev() {
    Amplify.configure(awsconfigDev as any);
    process.env.S3_USER_UPLOAD_BUCKET = 'corjl-user-upload-dev';
    process.env.S3_USER_CONTENT_BUCKET = 'corjl-user-content-dev';
    process.env.S3_WEBSITE_CONTENT_BUCKET = 'corjl-website-content-dev';
    process.env.S3_AWS_ACCESS_KEY_ID = 'REDACTED_AWS_ACCESS_KEY_ID';
    process.env.S3_AWS_SECRET_ACCESS_KEY = 'REDACTED_AWS_SECRET_ACCESS_KEY';
    process.env.DOMAIN_CORJL1_CALLBACK = 'http://corjl.local';
    process.env.CORJL_ENV_DOMAIN = 'https://dev.korjl.com';
    process.env.S3_DOWNLOAD_REQUESTS_BUCKET = 'corjl-download-requests-dev';
    process.env.DOMAIN_ASSET_GENERATION_SERVER = 'http://localhost:4100';
    process.env.ENVIRONMENT = 'dev';
    process.env.VITE_CDN_URL = 'https://dev.korjl.com';
    
    // Enable local Inkscape processing for optimized PDF export
    // This allows local testing without needing the image-generation-server running
    process.env.SUPPORT_INKSCAPE = 'true';

    process.env.APPSYNC_API_KEY = 'da2-ona4vo744nbc3kifs5iv3zdb5a';
    process.env.APPSYNC_API_ENDPOINT = awsconfigDev.API.aws_appsync_graphqlEndpoint;
    process.env.APPSYNC_API_REGION = awsconfigDev.API.aws_appsync_region;
    process.env.BASE_URL = awsconfigDev.base_url;
    process.env.EXTERNAL_API_ENDPOINT = awsconfigDev.API.endpoints[0].endpoint;

    // process.env.PUSHER_APP_ID = '957816';
    // process.env.PUSHER_APP_KEY = '2a7db0da241091ac4a6c';
    // process.env.PUSHER_APP_SECRET = '33456e3c7f576fb11c25';
    // process.env.PUSHER_APP_CLUSTER = 'us3';
  }

  public static amplifyConfigure() {
    this.awsDev();
  }
}

ConfigService.amplifyConfigure();

