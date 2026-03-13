export const awsconfig = {
  // Use environment variables instead of importing from 'aws-exports'
  api: {
    aws_appsync_graphqlEndpoint: process.env.APPSYNC_API_ENDPOINT,
    aws_appsync_region: process.env.APPSYNC_API_REGION,
    aws_appsync_authenticationType: "API_KEY",
    aws_appsync_apiKey: process.env.APPSYNC_API_KEY,
    base_url: process.env.BASE_URL ?? '',
    endpoints: [
      {
        name: "ExternalAPI",
        endpoint: `${process.env.EXTERNAL_API_ENDPOINT}`,
      },
    ],
  },
  sentry_dns: process.env.SENTRY_DSN ?? '',
  Storage: {
    AWSS3: {
      customPrefix: {
        public: "public/",
        protected: "protected/",
        private: "uploads/",
        image: "uploads/image/",
        zip: "uploads/zip/",
        font: "uploads/font/",
        design: "uploads/design/",
        shape: "uploads/shape/",
        output: "uploads/output/"
      },
    }
  },
};
