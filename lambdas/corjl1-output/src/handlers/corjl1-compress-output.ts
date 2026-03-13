import * as fs from 'fs';
import fetch from 'node-fetch';
import sharp from 'sharp';
import { Handler, Context } from 'aws-lambda';
import { PDFDocument } from 'pdf-lib';
import { PageFormat } from '@shared/API';
import { CompressOutputGenerate, OutputMeta } from '@corjl1-output/types';
import { getPublicKey } from '@shared/helpers/filename';
import { getContentTypeFile } from '@shared/helpers/utility';
import { randomString } from '@shared/helpers/string';
import { execShellCommand } from '@shared/helpers/execute';
import { SentryService } from '@shared/services/sentry';
import S3Service from '@shared/services/s3';

export type PngOptions = sharp.PngOptions & {
  effort?: number;
};

const compressPNGImage = async (outputMeta: OutputMeta, originalBuffer: Buffer) => {
  let options: PngOptions = {
    compressionLevel: 0,
    adaptiveFiltering: true,
    effort: 1,
  };
  if (outputMeta.scaleToFit) {
    options = {
      compressionLevel: 6,
      effort: 1,
    };
  }
  const bufferCompress = await sharp(originalBuffer).png(options).toBuffer();
  return bufferCompress;
};

const compressJPGImage = async (outputMeta: OutputMeta, originalBuffer: Buffer) => {
  const bufferCompress = await sharp(originalBuffer).jpeg({ quality: 90 }).toBuffer();
  return bufferCompress;
};

const compressPDFImage = async (outputMeta: OutputMeta, originalBuffer: Buffer) => {
  if (!outputMeta.flatten) {
    return;
  }

  return await new Promise<Buffer>(async (resolve, reject) => {
    const compressOutputDir = `/tmp/${randomString(false, 5)}`;
    if (!fs.existsSync(compressOutputDir)) {
      fs.mkdirSync(compressOutputDir);
    }
    console.log('>>> CompressOutput >> mkdirSync compressOutputDir >', compressOutputDir);

    try {
      const pdfPathTmp = `${compressOutputDir}/currentPDF.pdf`;
      const jpgOutputDir = `${compressOutputDir}/compressedJPG`;
      fs.writeFileSync(pdfPathTmp, originalBuffer);

      const command = [
        'pdftoppm',
        '-jpeg',
        `-r 300`,
        '-aa yes',
        // `-jpegopt quality=100`,
        `-scale-to-x ${outputMeta.outputWidth}`,
        `-scale-to-y ${outputMeta.outputHeight}`,
        pdfPathTmp,
        jpgOutputDir,
      ].join(' ');

      console.log('>>> CompressOutput >> execShellCommand Start >', command);
      await execShellCommand(command);
      console.log('>>> CompressOutput >> execShellCommand End >', command);

      const files = fs.readdirSync(compressOutputDir).filter((file) => file.indexOf('jpg') !== -1);
      console.log('>>> CompressOutput >> Files >', files);

      const SCREENSHOT_DEFAULT_PPI = 72;
      const ppiScale = SCREENSHOT_DEFAULT_PPI / outputMeta.outputPixelsPerUnit;
      const scaledWidth = Math.round(outputMeta.outputWidth) * ppiScale;
      const scaledHeight = Math.round(outputMeta.outputHeight) * ppiScale;

      const pdfDoc = await PDFDocument.create();
      for (const file of files) {
        const imgBuffer = fs.readFileSync(`${compressOutputDir}/${file}`);
        const jpgImage = await pdfDoc.embedJpg(imgBuffer);
        const jpgScaledDimensions = jpgImage.scale(ppiScale);
        const pagePdf = pdfDoc.addPage([scaledWidth, scaledHeight]);
        pagePdf.drawImage(jpgImage, {
          x: 0,
          y: 0,
          width: jpgScaledDimensions.width,
          height: jpgScaledDimensions.height,
        });
      }

      const compressedPdfBytes = await pdfDoc.save();
      resolve(compressedPdfBytes as Buffer);
    } catch (error) {
      console.log('>>> CompressOutput >> compressPDFImage ERROR >', error);
    } finally {
      if (fs.existsSync(compressOutputDir)) {
        fs.rmSync(compressOutputDir, { recursive: true, force: true });
        console.log('>>> CompressOutput >> rmSync pdfConverterResult >', compressOutputDir);
      }
    }
  });
};

const compressOutput = async (compressOutputGenerate: CompressOutputGenerate) => {
  const publicPath = compressOutputGenerate.executionResults.pageFilePath;
  console.log('>>> CompressOutput >> publicPath >', publicPath);

  const response = await fetch(`${process.env.CORJL_ENV_DOMAIN}/${getPublicKey(publicPath)}`);
  const arrayBuffer = await response.arrayBuffer();
  const originalBuffer = Buffer.from(arrayBuffer);
  console.log('>>> CompressOutput >> originalBuffer >', originalBuffer.length);

  const outputMeta = compressOutputGenerate.OutputMeta;
  let bufferCompress;
  switch (outputMeta.pageFormat) {
    case PageFormat.PDF:
      bufferCompress = await compressPDFImage(outputMeta, originalBuffer);
      break;
    case PageFormat.JPG:
      bufferCompress = await compressJPGImage(outputMeta, originalBuffer);
      break;
    case PageFormat.PNG:
      bufferCompress = await compressPNGImage(outputMeta, originalBuffer);
      break;
    case PageFormat.SVG:
      break;
    default:
      break;
  }
  if (!bufferCompress) {
    return;
  }
  console.log('>>> CompressOutput >> bufferCompress >', bufferCompress.length);

  // await S3Service.uploadByContent(bufferCompress, getPublicKey(publicPath, true), getContentTypeFile(outputMeta.pageFormat));
};

export const handler: Handler<CompressOutputGenerate, any> = SentryService.awsLambdaWrapHandler(
  async (event: CompressOutputGenerate, context: Context) => {
    console.log(`>>> CompressOutput >> EVENT > ${JSON.stringify(event)}`);
    const action = 'corjl1-compress-output';
    const transaction = SentryService.startTransaction(action);

    try {
      console.log(`>>> CompressOutput >> START > ${event.executionResults.pageFilePath}`);
      await compressOutput(event);
      console.log(`>>> CompressOutput >> END > ${event.executionResults.pageFilePath}`);
      return event.executionResults;
    } catch (error: any) {
      console.log('>>> CompressOutput >> ERROR >', error);
      SentryService.captureException(context, { error, input: event, action });
      return event.executionResults;
    } finally {
      transaction.end();
    }
  }
);
