import express from 'express';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import * as fs from 'fs';
import {
  AssetSubType,
  AssetType,
  AssetVariation,
  CreateAssetInput,
  EditorType,
  OrgType,
} from '@shared/API';
import { PutObjectOutput } from 'aws-sdk/clients/s3';
import { InputGetSvgDims } from '@image-generation-server/types';
import {
  GeneratePageBody,
  InputConvertSvgToPdf,
  InputConvertSvgToPdfOptimized,
  FinalizeEvent,
  GenerateDesignPage,
  InputConvertRGBToCMYK,
  PdfOptimizationResult,
} from '@output/types';
import { optimizeSvgImages, ImageOptimizationOptions } from '@output/services/svgImageOptimizer';
import { ImageAttributes, WatermarkConfig, SvgToPngInput } from '@shape/types';
import { getNameFromFile, randomString, slug, stripFirstDirectory } from '@shared/helpers/string';
import { fileNameFromS3Key } from '@shared/helpers/filename';
import { getOrgType, prepareWorkingDir } from '@shared/helpers/utility';
import { patchSvgContent, updateSvgDimensions } from '@shared/helpers/svg';
import { getSvgSharpInstance } from '@shape/helpers/svg-utils';
import { PageOutputGenerator } from '@output/generator/pageOutputGenerator';
import { execShellCommand } from '@shared/helpers/execute';
import S3 from '@shared/services/s3';
import { handlerAsset, uploadSvgContainTextToPng, uploadThumbSVG, uploadThumbSvgContainText, uploadToPNG } from '@shape/services/shapeService';
import { FinalizeOutputGenerator } from '@output/generator/finalizeOutputGenerator';
import WatermarkService from '@shared/services/assets/watermark';
import { getSvgInfo } from '@image-generation-server/services/process-svg-dimensions';
import ProcessSVGFilters from '@image-generation-server/services/process-svg-filters';
import { ThumbPageOutputGenerator } from '@output/generator/thumbPageOutputGenerator';

const router = express.Router();

router.get('/healthcheck', (req: any, res: any) => {
  res.send('ok');
});

router.get('/', (req: any, res: any) => {
  console.log('It worked with Corjl 2...');
  res.send('It worked with Corjl 2...');
});

router.post('/api/page-output-generator', async (req: any, res: any) => {
  const input: GeneratePageBody = req.body ?? {};
  console.log(JSON.stringify(input), 'input');
  if(!input.DesignPage || !input.OutputMeta) {
    return res.status(400).json({ 
      error: 'The field input invalid.',
      details: 'DesignPage and OutputMeta are required'
    });
  }

  const pageOutputGenerator = new PageOutputGenerator();
  try {
    if (input.DesignPage.bucket && input.DesignPage.key) {
      console.log('DesignPage contains data on S3. Starting fetch process');
      try {
        // Replace the S3 placeholder data with the actual DesignPage data for use throughout the rest of the file generation process
        input.DesignPage = await S3.fetchDesignPageDataFromS3<GeneratePageBody['DesignPage']>({
          key: input.DesignPage.key,
          bucket: input.DesignPage.bucket,
          pageId: `${input.DesignPage.pageId}`,
        });
        console.log('S3 fetch complete, retrieved DesignPage data: ', input.DesignPage);
      } catch (error) {
        console.error(`Error retrieving DesignPage data from S3 for page ${input.DesignPage.pageId}: `, error);
        res.status(500).send(JSON.stringify(error));
      }
    } else {
      console.log('No S3 file key found, using event data as-is');
    }
    const resultFilePath = await pageOutputGenerator.generateFileForPage(input);
    res.json({ resultFilePath });
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to generate page output',
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      details: error
    });
  } finally {
    await pageOutputGenerator.cleanup().catch(err => {
      console.error('Error during final cleanup:', err);
    });
  }
});

router.post('/api/finalize-output-generator', async (req: any, res: any) => {
  const input: FinalizeEvent = req.body ?? {};
  try {
    const result = await FinalizeOutputGenerator.generator(input);
    res.json(result);
  } catch (error) {
    res.status(500).send(JSON.stringify(error));
  }
});

router.post('/api/thumbnail-page-output-generator', async (req: any, res: any) => {
  const input: GenerateDesignPage = req.body ?? {};
  const thumbPageOutputGenerator = new ThumbPageOutputGenerator();
  try {
    const resultFilePath = await thumbPageOutputGenerator.createPageThumbnail(input);
    res.json({ resultFilePath });
  } catch (error) {
    res.status(500).send(JSON.stringify(error));
  } finally {
    await thumbPageOutputGenerator.cleanup().catch(err => {
      console.error('Error during final cleanup:', err);
    });
  }
});

router.post('/api/convert-svg-to-pdf', async (req: any, res: any) => {
  try {
    const input: InputConvertSvgToPdf = req.body;
    const query = req.query;
    const isUnflattenForSVGEditor = query.flatten !== 'true' && input.editorType === EditorType.SVG;
    const s3SvgObject = await S3.get(input.svgFilePath);
    if (!s3SvgObject || !s3SvgObject.Body) {
      res.status(500).send(JSON.stringify({error: 'svg not found'}));
    }
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    const tmpSvgInputFile = `${workingDirTmp}/${randomString(false, 5)}.svg`;
    const tmpPdfOutputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;
    let svgContent = s3SvgObject.Body?.toString() as string;
    const ExportSVGFilterService = new ProcessSVGFilters(input, svgContent);
    if (isUnflattenForSVGEditor) {
      svgContent = await ExportSVGFilterService.export();
    }
    fs.writeFileSync(tmpSvgInputFile, svgContent);
    const dpi = input.dpi || 96;
    const inkscapeCmd = `inkscape ${tmpSvgInputFile} --export-type=pdf --export-dpi=${dpi} -o ${tmpPdfOutputFile}`;
    console.log(`Exec ${inkscapeCmd} cmd`);
    await execShellCommand(inkscapeCmd);
    console.log(`Exec ${inkscapeCmd} cmd done`);
    const pdfBuffer = fs.readFileSync(tmpPdfOutputFile);
    fs.unlinkSync(tmpSvgInputFile);
    fs.unlinkSync(tmpPdfOutputFile);
    const outputDir = `public/output/${input.prefix}`;
    const pdfFilePath = `${outputDir}/${slug(input.title)}-${input.pageNumber}.pdf`;
    console.log(`upload ${pdfFilePath}`);
    await S3.uploadByContent(pdfBuffer, pdfFilePath, 'application/pdf');
    console.log(`upload ${pdfFilePath} done`);
    res.json({ pdfFilePath });
  } catch (error) {
    console.error(error);
    res.status(500).send(JSON.stringify(error));
  }
});

/**
 * Optimized SVG to PDF conversion endpoint
 * 
 * This endpoint optimizes embedded images in the SVG before converting to PDF,
 * resulting in significantly smaller file sizes (typically 60-80% smaller)
 * while maintaining acceptable visual quality.
 * 
 * Key optimizations:
 * 1. Converts opaque PNG images to JPEG (major file size reduction)
 * 2. Downsamples oversized images to target resolution
 * 3. Applies optimal compression settings
 * 
 * Use this endpoint instead of /api/convert-svg-to-pdf for smaller PDF files.
 */
router.post('/api/convert-svg-to-pdf-optimized', async (req: any, res: any) => {
  const startTime = Date.now();
  let workingDirTmp = '';
  
  try {
    const input: InputConvertSvgToPdfOptimized = req.body;
    const query = req.query;
    const isUnflattenForSVGEditor = query.flatten !== 'true' && input.editorType === EditorType.SVG;
    
    console.log('[Optimized PDF] Starting optimized PDF conversion...');
    console.log(`[Optimized PDF] SVG file: ${input.svgFilePath}`);
    
    // Fetch SVG from S3
    const s3SvgObject = await S3.get(input.svgFilePath);
    if (!s3SvgObject || !s3SvgObject.Body) {
      return res.status(404).json({ error: 'SVG file not found', svgFilePath: input.svgFilePath });
    }
    
    // Prepare working directory
    workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    const tmpSvgInputFile = `${workingDirTmp}/${randomString(false, 5)}.svg`;
    const tmpPdfOutputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;
    
    let svgContent = s3SvgObject.Body?.toString() as string;
    const originalSvgSize = Buffer.byteLength(svgContent, 'utf8');
    console.log(`[Optimized PDF] Original SVG size: ${(originalSvgSize / 1024 / 1024).toFixed(2)} MB`);
    
    // Apply SVG filter processing for unflattened SVG editor
    const ExportSVGFilterService = new ProcessSVGFilters(input, svgContent);
    if (isUnflattenForSVGEditor) {
      svgContent = await ExportSVGFilterService.export();
    }
    
    // Configure optimization options
    const optimizationOptions: ImageOptimizationOptions = {
      enabled: input.optimizationOptions?.optimizeImages !== false, // Default true
      jpegQuality: input.optimizationOptions?.jpegQuality ?? 85,
      maxResolution: input.optimizationOptions?.maxImageResolution ?? 4096,
      forcePng: input.optimizationOptions?.forcePng ?? false,
      targetDpi: input.dpi || 300,
    };
    
    // Apply image optimization to SVG
    console.log('[Optimized PDF] Starting image optimization...');
    const optimizationResult = await optimizeSvgImages(svgContent, optimizationOptions);
    const optimizedSvgContent = optimizationResult.optimizedSvg;
    const optimizedSvgSize = Buffer.byteLength(optimizedSvgContent, 'utf8');
    
    console.log(`[Optimized PDF] Optimized SVG size: ${(optimizedSvgSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`[Optimized PDF] SVG size reduction: ${optimizationResult.savings}`);
    
    // Write optimized SVG to temp file
    fs.writeFileSync(tmpSvgInputFile, optimizedSvgContent);
    
    // Convert to PDF using Inkscape
    const dpi = input.dpi || 96;
    const inkscapeCmd = `inkscape ${tmpSvgInputFile} --export-type=pdf --export-dpi=${dpi} -o ${tmpPdfOutputFile}`;
    console.log(`[Optimized PDF] Running Inkscape: ${inkscapeCmd}`);
    await execShellCommand(inkscapeCmd);
    console.log('[Optimized PDF] Inkscape conversion complete');
    
    // Read and upload PDF
    const pdfBuffer = fs.readFileSync(tmpPdfOutputFile);
    const pdfFileSize = pdfBuffer.length;
    console.log(`[Optimized PDF] Final PDF size: ${(pdfFileSize / 1024 / 1024).toFixed(2)} MB`);
    
    // Cleanup temp files
    fs.unlinkSync(tmpSvgInputFile);
    fs.unlinkSync(tmpPdfOutputFile);
    
    // Upload to S3
    const outputDir = `public/output/${input.prefix}`;
    const pdfFilePath = `${outputDir}/${slug(input.title)}-${input.pageNumber}-optimized.pdf`;
    console.log(`[Optimized PDF] Uploading to: ${pdfFilePath}`);
    await S3.uploadByContent(pdfBuffer, pdfFilePath, 'application/pdf');
    
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[Optimized PDF] Complete in ${totalTime}s`);
    
    // Return detailed result
    const result: PdfOptimizationResult = {
      pdfFilePath,
      originalSvgSize,
      optimizedSvgSize,
      pdfFileSize,
      optimizationStats: {
        imagesOptimized: optimizationResult.imagesOptimized,
        jpegConversions: optimizationResult.details.jpegConversions,
        pngPreserved: optimizationResult.details.preservedPng,
        downsampled: optimizationResult.details.downsampled,
        savings: optimizationResult.savings,
      },
    };
    
    res.json(result);
    
  } catch (error) {
    console.error('[Optimized PDF] Error:', error);
    res.status(500).json({
      error: 'Failed to create optimized PDF',
      message: error instanceof Error ? error.message : 'Unknown error',
      details: error,
    });
  } finally {
    // Cleanup working directory
    if (workingDirTmp && fs.existsSync(workingDirTmp)) {
      try {
        const files = fs.readdirSync(workingDirTmp);
        for (const file of files) {
          fs.unlinkSync(`${workingDirTmp}/${file}`);
        }
        fs.rmdirSync(workingDirTmp);
      } catch (cleanupError) {
        console.error('[Optimized PDF] Cleanup error:', cleanupError);
      }
    }
  }
});

router.post('/api/convert-rgb-to-cymk', async (req: any, res: any) => {
  try {
    const input: InputConvertRGBToCMYK = req.body;
    console.log(input.pdfFilePath, 'input.pdfFilePath..');
    const pdfObject = await S3.get(input.pdfFilePath);
    if (!pdfObject || !pdfObject.Body) {
      res.status(500).send(JSON.stringify({error: 'PDF File not found'}));
    }
    const workingDirTmp = `/tmp/${randomString(false, 5)}`;
    prepareWorkingDir(workingDirTmp);
    const tmpPdfInputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;
    const tmpPdfOutputFile = `${workingDirTmp}/${randomString(false, 5)}.pdf`;
    const [newPdfDoc, existPdfDoc] = await Promise.all([
      PDFDocument.create(),
      PDFDocument.load(pdfObject.Body as Buffer),
    ]);
    const copiedPages = await newPdfDoc.copyPages(
      existPdfDoc,
      existPdfDoc.getPageIndices()
    );
    copiedPages.forEach(page => newPdfDoc.addPage(page));
    const pdfBytes = await newPdfDoc.save();
    fs.writeFileSync(tmpPdfInputFile, pdfBytes);
    const convertRGBToCMYKCmd = `
      gs -sDEVICE=pdfwrite -dPDFSETTINGS=/prepress -dCompatibilityLevel=1.5 -dNOPAUSE -dBATCH -dQUIET -sColorConversionStrategy=CMYK -sOutputFile=${tmpPdfOutputFile} ${tmpPdfInputFile}
    `
    await execShellCommand(convertRGBToCMYKCmd);
    const newPdfBytes = fs.readFileSync(tmpPdfOutputFile);
    fs.unlinkSync(tmpPdfOutputFile);
    const outputDir = `public/output/${input.prefix}`;
    const pdfFilePath = `${outputDir}/${slug(input.title)}-${input.pageNumber}.pdf`;
    console.log(`upload ${pdfFilePath}`);
    await S3.uploadByContent(newPdfBytes, pdfFilePath, 'application/pdf');
    console.log(`upload ${pdfFilePath} done`);
    res.json({ pdfFilePath });
  } catch (error) {
    console.error(error);
    res.status(500).send(JSON.stringify(error));
  }
})

router.post('/api/get-svg-dimensions', async (req: any, res: any) => {
  try {
    const svgInfo = req.body as InputGetSvgDims;
    const input: InputGetSvgDims = {
      assetSubType: AssetSubType.SVG,
      svgContent: svgInfo.svgContent,
      isMigration: svgInfo.isMigration,
      isConvertToShape: svgInfo.isConvertToShape,
      orgId: svgInfo.orgId,
      name: svgInfo.name,
    };
    const info = await getSvgInfo(input);
    console.log('svgInfo with puppetter ...', JSON.stringify(info));
    res.status(200).json(info);
  } catch (error) {
    console.error(error);
    res.status(500).send(JSON.stringify(error));
  }
});

const trimPngHandler = async (s3Body: Buffer) => {
  const sharpParams: Record<string, any> = {
    limitInputPixels: false,
    failOn: 'none',
    failOnError: false,
  };
  console.log('trimPngHandler load sharp');
  const originalImage = sharp(<Buffer>s3Body, sharpParams);
  const trimmedPng = originalImage.trim({
    background: '#00000000',
    threshold: 1, // only removes fully transparent
    lineArt: false, // prevent cut off glow edges if set true
  } as any);
  const { data, info: metadata } = await trimmedPng.toBuffer({ resolveWithObject: true });
  console.log('trimPngHandler done trim + buffer');
  return {
    data,
    metadata,
  };
};

router.post('/api/get-trim-png', async (req: any, res: any) => {
  try {
    const input: { bucket: string; key: string } = req.body ?? {};
    if (!input.bucket || !input.key) {
      res.status(400).send('Invalid input');
      return;
    }
    const s3File = await S3.get(input.key, input.bucket);
    if (!s3File) {
      res.status(404).send('File not found');
      return;
    }
    const { data, metadata } = await trimPngHandler(s3File.Body as Buffer);
    const filename = fileNameFromS3Key(input.key);
    const trimmedKey = input.key
      .replace('uploads/', 'outputs/')
      .replace(`/${filename}`, `/trimmed-${filename}`);
    const result = await S3.put({
      Bucket: input.bucket,
      Body: data,
      Key: trimmedKey,
      ContentType: 'image/png',
    });
    if (result) {
      const body = {
        metadata: {
          width: metadata.width,
          height: metadata.height,
          size: metadata.size,
        },
        key: trimmedKey,
        bucket: input.bucket,
      };
      res.status(200).json(body);
      return;
    }
    res.status(500).send('Failed to save trimmed image');
  } catch (error) {
    console.log('error', error);
    res.status(500).send(JSON.stringify(error));
  }
});

router.post('/api/svg-to-png', async (req: any, res: any) => {
  try {
    console.log('API convert SVG to PNG', req.body);
    const { s3Info, asset, assetVariation, configs } = req.body as SvgToPngInput;
    const { s3Key, eTag, bucket, destinationBucket, originalMetadata } = s3Info;
    const { checksum, svgContainText, assetSubType, shapeSubType } = asset;
    const { optimizedKey, originalToKey, thumbKey, watermarkedKey } = assetVariation;
    const { forceUsePuppeteer } = configs || {}; // use when sharpjs layer on lambda can't convert svg to png

    const s3File = await S3.get(s3Key, bucket);
    const filename = fileNameFromS3Key(s3Key);

    const originSvg: string = (<Buffer>s3File.Body).toString().replace(/\n/g, ' ');

    const orgId: string = originalMetadata.org_id;
    const isMigration: boolean = originalMetadata.corjl_version === '1';
    const watermarkType = originalMetadata.watermark_type as WatermarkConfig['watermarkType'];

    let contentSvg: string = patchSvgContent(originSvg);
    // set max values is 2000 if it's exceed
    contentSvg = updateSvgDimensions(contentSvg);

    const uploadParams = {
      Bucket: destinationBucket,
      ContentType: 'image/svg+xml',
    };

    let promises: Promise<{
      body?: Buffer;
      metadata:
        | sharp.OutputInfo
        | {
            size: number;
            width: number;
            height: number;
          };
      result: PutObjectOutput;
    }>[] = [];

    if (svgContainText || forceUsePuppeteer) {
      promises = [
        uploadSvgContainTextToPng(
          { ...uploadParams, Key: optimizedKey, ContentType: 'image/png' },
          contentSvg,
          {
            width: 800,
            height: 800,
          }
        ),
        uploadSvgContainTextToPng(
          { ...uploadParams, Key: originalToKey, ContentType: 'image/png' },
          contentSvg,
          {
            width: 1200,
            height: 1200,
          }
        ),
        uploadThumbSvgContainText(
          { ...uploadParams, Key: thumbKey, ContentType: 'image/png' },
          contentSvg
        ),
      ];
    } else {
      const { originalSvg } = await getSvgSharpInstance(contentSvg);

      promises = [
        uploadToPNG({ ...uploadParams, Key: optimizedKey, ContentType: 'image/png' }, originalSvg, {
          width: 800,
          height: 800,
        }),
        uploadToPNG(
          { ...uploadParams, Key: originalToKey, ContentType: 'image/png' },
          originalSvg,
          {
            width: 1200,
            height: 1200,
          }
        ),
        uploadThumbSVG({ ...uploadParams, Key: thumbKey, ContentType: 'image/png' }, originalSvg),
      ];
    }
    const uploadValues = await Promise.all(promises);

    const optimizedInfo = uploadValues[0].metadata as sharp.OutputInfo;
    const originalInfo = uploadValues[1].metadata as sharp.OutputInfo;
    const thumbInfo = uploadValues[2].metadata as sharp.OutputInfo;

    const assetVariations = [
      {
        assetVariation: AssetVariation.ORIGINAL,
        filePath: stripFirstDirectory(originalToKey),
        fileSize: originalInfo.size,
      },
      {
        assetVariation: AssetVariation.THUMBNAIL,
        filePath: stripFirstDirectory(thumbKey),
        fileSize: thumbInfo.size,
      },
      {
        assetVariation: AssetVariation.OPTIMIZED,
        filePath: stripFirstDirectory(optimizedKey),
        fileSize: optimizedInfo.size,
      },
    ];

    if (getOrgType(orgId) === OrgType.DESIGN && watermarkedKey && watermarkType) {
      const optimizedPngBuffer = uploadValues[0]?.body;
      if (optimizedPngBuffer) {
        const originalImage = sharp(
          <Buffer>optimizedPngBuffer,
          <any>{ limitInputPixels: false, failOn: 'none' }
        );
        const watermarkConfig: WatermarkConfig = {
          orgId,
          watermarkType,
        };
        const watermarkResult = await WatermarkService.getSvg2PngWatermark(
          { ...uploadParams, Key: watermarkedKey, ContentType: 'image/png' },
          originalImage,
          watermarkConfig
        );
        if (watermarkResult) {
          const { fileSize } = watermarkResult;
          assetVariations.push({
            assetVariation: AssetVariation.DEMO_WATERMARK,
            filePath: stripFirstDirectory(watermarkedKey),
            fileSize,
          });
        }
      }
    }

    let attributes: Record<string, any> = {};
    if (isMigration) {
      attributes.isMigration = true;
      if (shapeSubType) {
        attributes.shapeSubType = shapeSubType;
      }
    }

    attributes = {
      ...attributes,
      format: 'png',
      origWidth: originalInfo.width,
      origHeight: originalInfo.height,
      optimizeWidth: optimizedInfo.width,
      optimizeHeight: optimizedInfo.height,
      thumbWidth: thumbInfo.width,
      thumbHeight: thumbInfo.height,
      fileSize: originalInfo.size,
      scaleX: 1,
      scaleY: 1,
    } as ImageAttributes;


    const processedAsset: CreateAssetInput = {
      assetType: AssetType.GRAPHIC,
      assetSubType,
      assetVariations,
      checksum,
      attributes: JSON.stringify(attributes),
      name: getNameFromFile(filename),
      filename: filename,
      orgId,
      notify: originalMetadata.no_notify === 'true' ? false : true,
      keywords: originalMetadata.keywords,
    };
    const handleResult = await handlerAsset(originalMetadata, { ...processedAsset, eTag });
    res.status(200).json(handleResult);
  } catch (error) {
    console.log('svg to png error', error);
    res.status(500).send(JSON.stringify(error));
  }
});

export default router;

