import { Context, S3Event } from "aws-lambda";
import * as AWS from "aws-sdk";
import {
  Setting,
  SettingEntityType,
  SettingCategory,
} from '@shared/API';
import { WatermarkType } from '@watermark/types';
import { stripFirstDirectory, randomString } from "@shared/helpers/string";
import SettingApi from "@shared/api/settingApi";
import { SentryService } from "@shared/services/sentry";
import PusherService from "@shared/services/pusher";

export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {
  console.log('Event', JSON.stringify(event));

  await Promise.all(
    event.Records.map(async (record) => {
      const srcKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
      const srcBucket = record.s3.bucket.name;
      console.log(srcKey, 'srcKey...');
      console.log(srcBucket, 'srcBucket...');
      const s3 = new AWS.S3({
        apiVersion: '2006-03-01',
        accessKeyId: process.env.S3_AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.S3_AWS_SECRET_ACCESS_KEY,
        region: 'us-west-2'
      });
      const s3File = await s3.getObject({ Bucket: srcBucket, Key: srcKey }).promise();
      const orgId = s3File.Metadata?.org_id ?? '0';

      const action = `s3 upload handler for ${srcBucket}:${srcKey}`;
      const transaction = SentryService.startTransaction(action);
      SentryService.setUser({id: orgId});
      
      try {
        const notify = s3File.Metadata?.notify === 'false' ? false : true;
        const watermarkType = s3File.Metadata?.watermark_type ?? WatermarkType.OVERLAY;
        const originalMetadata = s3File.Metadata as any;
        console.log(originalMetadata, 'originalMetadata...');
        const path = `public/assets/org/${orgId}/watermark/`;
        const watermarkedKey = path.concat(randomString(true));
        console.log(watermarkedKey, 'watermarkedKey');
        const inputCopy: AWS.S3.Types.PutObjectRequest = {
          Bucket: `${process.env.S3_USER_CONTENT_BUCKET}`,
          Key: watermarkedKey,
          Body: s3File.Body,
          ContentType: 'image/png',
          CacheControl: "no-cache",
        }
        console.log(inputCopy, 'inputCopy');
        const copyResult = await s3.putObject(inputCopy).promise();
        console.log("copy result: ", JSON.stringify(copyResult));
        const lastSlash = srcKey.lastIndexOf("/") + 1;
        const filename = srcKey.substring(lastSlash).replace(/\+/g, " ");
        const filePath = stripFirstDirectory(watermarkedKey);

        const settingByCategory = await SettingApi.getSettingByEntityCategory({
          entityType: SettingEntityType.ORGANIZATION,
          entityId: orgId,
          category: SettingCategory.DEMO,
        });
        console.log('SettingByCategory:', settingByCategory);

        let watermarkUpdate = {} as {[key: string]: string};
        if (watermarkType === WatermarkType.IMAGE) {
          watermarkUpdate = {
            imageWatermarkPath: filePath,
            imageWatermarkFilename: filename,
          };
        } else {
          watermarkUpdate = {
            overlayWatermarkPath: filePath,
            overlayWatermarkFilename: filename,
          };
        }

        let demoSetting = null;
        if (!settingByCategory) {
          demoSetting = await SettingApi.createSetting({
            entityType: SettingEntityType.ORGANIZATION,
            entityId: orgId,
            category: SettingCategory.DEMO,
            subCategory: 'watermarkSettings',
            payload: JSON.stringify(watermarkUpdate),
            orgId: orgId,
          }) as Setting;
        } else {
          for (const key of Object.keys(watermarkUpdate)) {
            demoSetting = await SettingApi.updateSettingAttribute({
              entityType: SettingEntityType.ORGANIZATION,
              entityId: orgId,
              category: SettingCategory.DEMO,
              subCategory: 'watermarkSettings',
              attribute: key,
              value: watermarkUpdate[key],
            }) as Setting;
          }
        }
        console.log('DemoSetting:', demoSetting);
  
        if (notify) {
          await PusherService.trigger(orgId, 'watermark-uploaded', demoSetting);
        }
        transaction.finish();
      } catch (error) {
        console.error(error, 'Error...');
        const input = { srcKey, srcBucket, metadata: s3File.Metadata }
        SentryService.captureException(context, { error, input, action });
        transaction.finish();        
      }
    })
  );
});
