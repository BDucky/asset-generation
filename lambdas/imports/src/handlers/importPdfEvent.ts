import { S3Event, Context } from "aws-lambda";
import {
  PDFDocument,
} from 'pdf-lib';
import {
  LogEventRole,
  LogEventStatus,
  VisibilityLevel,
  LogEventType,
} from "@shared/API";
import { MetaDataUploadAsset } from "@shared/types";
import {
  ImportDesignData,
  ImportPageDesignData,
} from "@imports/types";
import { fileNameFromS3Key } from "@shared/helpers/filename";
import { SentryService } from "@shared/services/sentry";
import S3Service from "@shared/services/s3";
import { delay } from "@shared/helpers/utility";
import { generateChecksum } from '@shared/helpers/file';
import PdfConverter from "@imports/services/converter/PdfConverter";
import ImportDesignService from "@imports/services/importDesignService";
import LogEventApi from "@shared/api/logEventApi";
import { registerFontByFontUrl } from "@imports/utils/font";
import AssetApi from "@imports/api/assetApi";

process.env.FONTCONFIG_PATH = '/opt/lib/etc/fonts';
export const handler = SentryService.awsLambdaWrapHandler(async (event: S3Event, context: Context) => {
  const domain = process.env.CORJL_ENV_DOMAIN;
  console.log('Event', JSON.stringify(event));
  await AssetApi.prepareBasicShapes();
  await Promise.all(
    event.Records.map(async (record) => {
      const srcKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));
      const srcBucket = record.s3.bucket.name;
      const s3File = await S3Service.get(srcKey, srcBucket);
      const filename = fileNameFromS3Key(srcKey);
      const s3eTag = record.s3.object.eTag;
      const originalMetadata = s3File.Metadata as unknown as MetaDataUploadAsset;
      const action = 'import-upload-pdf-event';
      const transaction = SentryService.startTransaction(action);
      const orgId = originalMetadata.org_id;
      SentryService.setUser({ orgId: originalMetadata.org_id });

      try {
        // console.log(JSON.stringify(originalMetadata), 'originalMetadata...');
        const fontFamilyDefault = 'Times';
        await registerFontByFontUrl(fontFamilyDefault, `${domain}/cdn/fonts/default/TimesNewRoman.ttf`);
        const pdfBuffer = s3File.Body as Buffer;
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const checksum = generateChecksum(pdfBuffer);
        const pdfTitle = pdfDoc.getTitle() ?? filename;
        // console.log(`pdfTitle: ${pdfTitle} | filename: ${filename} | checksum: ${checksum}`);
        const pdfPages = pdfDoc.getPages();
        const FromPDF = require('@imports/lib/FromPDF.js').FromPDF;
        const designPageDatas: ImportPageDesignData[] = [];
        const gev = new PdfConverter(fontFamilyDefault);
        await delay(200);
        await Promise.all(pdfPages.map(async (_, pageIndex) => {
          const pagePdfDoc = await PDFDocument.create();
          const [page] = await pagePdfDoc.copyPages(pdfDoc, [pageIndex]);
          pagePdfDoc.addPage(page);
          const pagePdfBuffer = await pagePdfDoc.save();
          const resultParsePdf = await new Promise((resolve) => {
            FromPDF.Parse(pagePdfBuffer, gev, (result: ImportPageDesignData) => {
              resolve(result);
            });
          });
          designPageDatas[pageIndex] = resultParsePdf as ImportPageDesignData;
        }));

        const importDesignData: ImportDesignData = {
          s3eTag,
          designName: pdfTitle || filename,
          pages: designPageDatas,
          checksum,
          setId: originalMetadata?.set_id,
        };

        console.time('importDesignData');
        const importDesignService = new ImportDesignService(orgId, importDesignData);
        const designDetails = await importDesignService.importDesignData();
        console.timeEnd('importDesignData');
        transaction.end();
        // await LogEventApi.addLogEvent({
        //   "role": LogEventRole.SUPPORT,
        //   "status": LogEventStatus.SUCCESS,
        //   "visibilityLevel": VisibilityLevel.OWNER,
        //   "itemId": filename,
        //   "itemType": "design",
        //   "eventType": LogEventType.CREATE,
        //   "eventModel": "ImportPDF",
        //   "creatorOrgId": orgId,
        //   "message": `Import ${designDetails.designName} Success`,
        // });
      } catch (error: any) {
        console.error(error, error.message, 'Error...');
        const input = { srcKey, srcBucket, originalMetadata };
        SentryService.captureException(context, { error, input, action });
        transaction.end();
        context.fail(error);
      }
    })
  );
});
