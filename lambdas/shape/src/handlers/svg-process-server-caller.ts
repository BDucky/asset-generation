import axios from 'axios';
import { Context, SQSEvent } from 'aws-lambda';
import { SvgToPngInput } from '@shape/types';
import { SentryService } from '@shared/services/sentry';
import { getPusherChannel } from '@shared/helpers/utility';
import PusherService from '@shared/services/pusher';

export const handler = SentryService.awsLambdaWrapHandler(
  async (event: SQSEvent, context: Context) => {
    console.log('Event', JSON.stringify(event));

    const action = 'svg-process-server-caller';
    const transaction = SentryService.startTransaction(action);

    const domainServer = `${process.env.DOMAIN_ASSET_GENERATION_SERVER}/asset-generation/corjl2`;
    const axiosUrl = `${domainServer}/api/svg-to-png`;

    await Promise.all(
      event.Records.map(async (record: Record<string, any>) => {
        const { s3Info, asset, assetVariation, configs } = JSON.parse(record.body || '{}');

        const input: SvgToPngInput = {
          s3Info,
          asset,
          assetVariation,
          configs,
        };

        try {
          const axiosConfig = { headers: { 'Content-Type': 'application/json' } };
          const { data } = await axios.post(axiosUrl, input, axiosConfig);
          console.log('process SVG by server result', data);
          return data;
        } catch (error: any) {
          console.error('Error process SVG by server', error);
          SentryService.captureException(context, { error, input, action });

          const pusherChannel: string = getPusherChannel(s3Info.originalMetadata);
          await PusherService.trigger(pusherChannel, 'GRAPHIC-uploaded', {
            asset: {
              eTag: s3Info.eTag,
              name: s3Info.originalMetadata.name,
              assetType: s3Info.originalMetadata.asset_type,
            },
            status: {
              code: 415,
              message: 'Unable To Process Asset',
            },
          });

          return undefined;
        } finally {
          transaction.finish();
        }
      })
    );
  }
);
