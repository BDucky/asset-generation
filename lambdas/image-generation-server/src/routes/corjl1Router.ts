import express from 'express';
import { GeneratePageBody, FileAssemblerInput, GenerateThumbDesignPageInput } from '@corjl1-output/types';
import { PageOutputGeneratorCorjl1 } from '@corjl1-output/generator/pageOutputGeneratorCorjl1';
import { FileAssemblerCorjl1 } from '@corjl1-output/generator/fileAssemblerCorjl1';
import { ThumbPageOutputGeneratorCorjl1 } from '@corjl1-output/generator/thumbPageOutputGeneratorCorjl1';

const router = express.Router();

router.get('/', async (req: any, res: any) => {
  console.log('It worked with Corjl 1....');
  res.send('It worked with Corjl 1....');
});

router.post('/api/page-output-generator', async (req: any, res: any) => {
  const input: GeneratePageBody = req.body ?? {};
  console.log('Corjl1Server start page-output-generator:', JSON.stringify(input));
  if (!input.CurrentPage || !input.OutputMeta) {
    res.status(400).send({ error: 'The field input invalid.' });
  }

  const pageOutputGeneratorCorjl1 = new PageOutputGeneratorCorjl1();
  try {
    const resultFilePath = await pageOutputGeneratorCorjl1.generateFileForPage(input);
    console.log('Corjl1Server done page-output-generator:', resultFilePath);
    res.json({ resultFilePath });
  } catch (error: any) {
    res.status(500).send(error.message ?? JSON.stringify(error));
  } finally {
    await pageOutputGeneratorCorjl1.cleanup();
  }
});

router.post('/api/finalize-output-generator', async (req: any, res: any) => {
  const input: FileAssemblerInput = req.body ?? {};
  console.log('Corjl1Server start finalize-output-generator:', JSON.stringify(input));
  try {
    const resultFilePaths = await FileAssemblerCorjl1.assembleOutputFile(input);
    console.log('Corjl1Server done page-output-generator:', JSON.stringify(resultFilePaths));
    res.json({ resultFilePaths });
  } catch (error: any) {
    res.status(500).send(error.message ?? JSON.stringify(error));
  }
});

router.post('/api/thumbnail-page-output-generator', async (req: any, res: any) => {
  const input: GenerateThumbDesignPageInput = req.body ?? {};
  console.log('Corjl1Server start thumbnail-page-output-generator:', JSON.stringify(input));
  const thumbPageOutputGeneratorCorjl1 = new ThumbPageOutputGeneratorCorjl1();
  try {
    const resultFilePath = await thumbPageOutputGeneratorCorjl1.createCorjl1DesignPageThumbnail(input);
    res.json({ resultFilePath });
  } catch (error) {
    res.status(500).send(JSON.stringify(error));
  } finally {
    await thumbPageOutputGeneratorCorjl1.cleanup().catch((err) => {
      console.error('Error thumbnail-page-output-generator cleanup:', err);
    });
  }
});

export default router;
