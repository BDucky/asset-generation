import { Context, S3Event } from 'aws-lambda';
import mime from 'mime';
import * as AWS from 'aws-sdk';
import {
  ListingVersionType,
} from '@shared/API';
import { randomString, stripFirstDirectory } from '@shared/helpers/string';
import { SentryService } from "@shared/services/sentry";
import ListingApi from '@thumbs/api/listingApi';
import IntegrationApi from '@thumbs/api/integrationApi';
import UserApi from '@thumbs/api/userApi';
import OrgApi from '@shared/api/organizationApi';
import PusherService from '@shared/services/pusher';

enum ThumbEntityType {
  USER = "USER",
  ORGANIZATION = "ORGANIZATION",
  DESIGN = "DESIGN",
  LISTING = "LISTING",
  INTEGRATION = "INTEGRATION",
}

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {

  console.log('event', JSON.stringify(event));

  const s3 = new AWS.S3({ apiVersion: '2006-03-01' });

  await Promise.all(
    event.Records.map(async (record) => {
      const srcKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
      const srcBucket = record.s3.bucket.name;
      const eTag = record.s3.object.eTag;
      console.log(srcKey, 'srcKey...');
      console.log(srcBucket, 'srcBucket...');
      const ContentType = mime.getType(srcKey) || 'image/png';
      console.log(ContentType, 'ContentType');

      const s3File = await s3
        .getObject({ Bucket: srcBucket, Key: srcKey })
        .promise();

      const originalMetadata = s3File.Metadata || {};
      const prefix = originalMetadata.prefix;
      const orgId = originalMetadata.org_id ?? '0';
      const notify = originalMetadata.notify === 'false' ? false : true;
      const entityType = originalMetadata.entity_type as ThumbEntityType;
      const entityId = originalMetadata.entity_id as string;
      const entityVersion = originalMetadata.entity_version as string;
      const path = `public/assets/org/${orgId}/thumbs/${prefix}/`;
      const thumbsKey = path.concat(randomString(true));
      console.log(thumbsKey, 'thumbsKey');

      const action =  `s3 upload handler for ${srcBucket}:${srcKey}`;
      const transaction = SentryService.startTransaction(action);
      SentryService.setUser({ id: orgId });
      
      try {
        if (!prefix || !orgId) {
          if (notify) {
            await PusherService.trigger(orgId, 'thumbs-uploaded', {
              status: 404,
              error: 'Missing prefix or orgId',
            });
          }
          transaction.finish();
          return;
        }
  
        const inputCopy: AWS.S3.Types.PutObjectRequest = {
          Bucket: `${process.env.S3_USER_CONTENT_BUCKET}`,
          Key: thumbsKey,
          Body: s3File.Body,
          ContentType,
          CacheControl: 'no-cache',
        };
        const copyResult = await s3.putObject(inputCopy).promise();
        console.log('copy result: ', JSON.stringify(copyResult));
        const lastSlash = srcKey.lastIndexOf('/') + 1;
        const filename = srcKey.substring(lastSlash).replace(/\+/g, ' ');
        const filePath = stripFirstDirectory(thumbsKey);
  
        if (entityType) {
          switch (entityType) {
            case ThumbEntityType.LISTING:
              const listingInfo = await ListingApi.getListing({
                listingId: entityId,
                listingVersionType: ListingVersionType.PUBLISHED,
              });
              if (listingInfo) {
                await ListingApi.updateListing({
                  listingId: listingInfo.listingId,
                  version: listingInfo.version,
                  listingThumbnail: filePath,
                  updatedAt: listingInfo.updatedAt,
                  skipUpdatedAt: true
                });
              }
              break;
            case ThumbEntityType.INTEGRATION:
              const org = await OrgApi.getOrganization(orgId);
              if  (org && !org.logoUrl) {
                await OrgApi.updateOrganization({ orgId: entityId, logoUrl: filePath });
              }
              await IntegrationApi.updateShopLogoIntegration(entityId, filePath);
              break;
            case ThumbEntityType.ORGANIZATION:
              await OrgApi.updateOrganization({ orgId: entityId, logoUrl: filePath });
              break;
            case ThumbEntityType.USER:
              await Promise.all([
                UserApi.updateAvatarUser(entityId, filePath),
                OrgApi.updateOrganization({ orgId, avatarUrl: filePath }),
              ]);
              break;
            default:
              break;
          }
        }
  
        if (notify) {
          const pusherData = {
            status: 200,
            filename,
            filePath,
            eTag,
          };
          console.log('pusherData', JSON.stringify(pusherData));
          await PusherService.trigger(orgId, 'thumbs-uploaded', pusherData);
        }
        transaction.finish();
      } catch (error) {
        console.error(error, 'Error...');
        const input = { srcKey, srcBucket, originalMetadata };
        SentryService.captureException(context, { error, input, action });
        transaction.finish();
      }
    })
  );
});
