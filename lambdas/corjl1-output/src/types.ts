import { DesignUnit, MultiplePerPage, PageFormat, OutputFormat } from '@shared/API';

export type GeneratePageBody = {
  CurrentPage: CurrentPage;
  OutputMeta: OutputMeta;
};

export type CurrentPage = {
  pageId: number;
};

export type ExecutionResult = {
  pageFilePath: string;
  pageId: number;
}

export type CompressOutputGenerate = GeneratePageBody & {
  executionResults: ExecutionResult;
};

export type OutputMeta = {
  outputId: string;
  userId: string | number;
  designId: string | number;
  orderId?: string | null;
  orgId?: string | null;
  printPageMap: Array<{ pageId: number }>;
  outputHeight: number;
  outputWidth: number;
  outputUnit: DesignUnit;
  outputPixelsPerUnit: number;
  multiplePerPage: MultiplePerPage;
  flatten: boolean;
  fitToEdge: boolean;
  scaleToFit?: boolean;
  showBleed?: boolean;
  showTrimMarks?: boolean;
  title: string;
  pageFormat: PageFormat;
  outputFormat: OutputFormat;
  notifyEmail?: string;
};

export type FinalizeOutput = OutputMeta & {
  ExecutionResults: ExecutionResult[];
};

export type FileGeneratorInput = {
  designName: string;
  designId: string | number;
  pageId: number;
  pageWidth: number;
  pageHeight: number;
  pixelsPerInch: number;
  pageFormat: PageFormat;
  flatten: boolean;
  keyCache: string;
  scaleToFit?: boolean;
};

export type FileAssemblerInput = {
  designName: string;
  designId: string | number;
  executionResults: ExecutionResult[];
  outputWidth: number;
  outputHeight: number;
  outputPixelsPerUnit: number;
  outputUnit: DesignUnit;
  multiplePerPage: MultiplePerPage;
  fitToEdge: boolean;
  pageFormat: PageFormat;
  outputFormat: OutputFormat;
  keyCache: string;
};

export type SVGTagHtml = 'svg' | 'style' | 'head' | 'image' | 'text' | 'textPath' | 'tspan';

export type SVGImageStyles = {
  id?: string;
  fill?: string;
  href: string;
  viewBox?: string;
  width?: string;
  height?: string;
  x?: string;
  y?: string;
  filter?: string;
  preserveAspectRatio?: string;
  style?: string;
};

export type SVGTextStyles = {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fontSize?: number;
  letterSpacing?: number;
  size?: number;
  strokeWidth?: number;
  strokeOpacity?: number;
  dy?: number;
  fontFamily?: string;
  fontWeight?: string;
  fill?: string;
  fontStyle?: string;
  style?: string;
  textAnchor?: string;
  transform?: string;
  stroke?: string;
  filter?: string;
  href?: string;
  preserveAspectRatio?: string;
  viewBox?: string;
};

export type SVGPositionSections = {
  top: number;
  left: number;
};

export type SVGSection = {
  innerHTML: string;
  textPath: string;
  type: 'TEXT' | 'TEXT_CLIP_PATH' | 'IMAGE';
  clipPathHtml: string;
  result: { image: string; imagePath?: string }[];
};

export type ChromiumPageInput = {
  pageId: number;
  keyCache: string;
  designId: string | number;
  filePath: string;
  printPageMap: Array<{ pageId: number }>;
};

export type GenerateThumbDesignPageInput = {
  filePath: string;
  corjl2OrgId: string;
  pageId: number;
  widthThumb: number;
  heightThumb: number;
  corjl1DesignId: number;
  corjl2DesignId: string | null;
  sourceOrderId: string | null;
  corjl1DesignOrderId: number | null;
  printPageMap: Array<{ pageId: number }>;
};