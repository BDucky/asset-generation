import { OutputFormat, PageFormat } from '@shared/API';
import { slug } from '@shared/helpers/string';

type OutputFile = {
  designId: string | number;
  designName: string;
  keyCache: string;
  pageId?: number;
};

type InputFileGenerator = Omit<OutputFile, 'designName'>;

interface OutputFileFinalize extends OutputFile {
  outputFormat: OutputFormat;
}

interface OutputFileGenerator extends OutputFile {
  pageFormat: PageFormat;
}

const fileDir = 'public/output/corjl1';

export const getdOutputPathFinalize = (output: OutputFileFinalize): string => {
  const outputDir = `${fileDir}/downloads/design_${output.designId}/${output.keyCache}`;
  let outputName = `${slug(output.designName)}`;
  if (output.pageId) {
    outputName = `${outputName}_${output.pageId}`;
  }
  const outputPath = `${outputDir}/${outputName}.${output.outputFormat.toLowerCase()}`;
  return outputPath;
};

export const getOutputPathGenerator = (output: OutputFileGenerator): string => {
  const outputDir = `${fileDir}/download/design_${output.designId}/${output.keyCache}`;
  let outputName = `${slug(output.designName)}`;
  if (output.pageId) {
    outputName = `${outputName}_${output.pageId}`;
  }
  const outputPath = `${outputDir}/${outputName}.${output.pageFormat.toLowerCase()}`;
  return outputPath;
};

export const getInputPathGenerator = (input: InputFileGenerator): string => {
  if (!input.pageId) {
    return `${fileDir}/html/design_${input.designId}/${input.keyCache}/page.html`;
  }
  return `${fileDir}/html/design_${input.designId}/${input.keyCache}/page_${input.pageId}.html`;
};

export const getDataByTitle = (title: string): { channel: string; keyCache: string; designName: string } => {
  const [channel, keyCache, designName] = title.split('/');
  return {
    channel,
    keyCache,
    designName,
  };
};
