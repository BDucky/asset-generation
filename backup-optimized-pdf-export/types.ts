import {
  AssetType,
  AssetVariation,
  AssetSubType,
  DesignPage,
  PageSection,
  EditorType,
  ListingDesign,
  Output,
  DesignUnit,
  DesignType,
  PageFormat,
  AssetMeta,
} from "@shared/API";

export type GraphQLResult<T> = {
  data: T;
};

export type GeneratePageBody = {
  DesignPage: GenerateDesignPage;
  OutputMeta: Output;
}

export interface AssetInput {
  assetId: string;
  assetType: AssetType;
  assetSubType: AssetSubType;
  assetVariation?: AssetVariation;
}

export interface ImageAttributes {
  format: string,
  width: number, // tmp: remove in future
  height: number, // tmp: remove in future
  origWidth: number,
  origHeight: number,
  optimizeWidth: number,
  optimizeHeight: number,
  thumbWidth: number,
  thumbHeight: number,
  fileSize: number,
  scaleX: number,
  scaleY: number,
}

export interface SvgAttributes extends ImageAttributes {
  numberOfColors: number,
  colors: string[],
}

export type FontAttributes = {
  fileSize: number,
  fontname: string,
  origFontfamily: string,
  fontfamily: string,
  format: string,
  macstyle?: string | number,
  license?: string,
  italicangle?: string,
  weight?: string,
  source?: string,
  fontversion: number | string,
  glyphs: number,
};

export type AssetAttributes = ImageAttributes | SvgAttributes | FontAttributes;
export interface GenerateDesignPage extends DesignPage {
  bucket?: string;
  key?: string;
  orgId: string;
  designId: string;
  version: string | number;
  displayUnit: DesignUnit;
  pixelsPerUnit: number;
  pageBleed: string;
  pageSections: PageSection[];
  editorType: EditorType;
  designType: DesignType;
  payload?: string | null;
  pageWidth: string;
  pageHeight: string;
}

export interface GenerateListingThumb {
  listingId: string;
  version: number;
  designMap: string[];
  designs?: {
    items: ListingDesign[];
  };
}

export type ElementType =
 'textbox' |
 'image' |
 'svg' |
 'shape' |
 'line-shape' |
 'clipping-mask' |
 'clipping-text' |
 'gif' |
 'background' |
 'group'
 ;

 export interface ItemSetReference {
  itemType: string,
  setId: string,
  setType: string,
}

 export interface AssetAttribute {
  selected: string,
  selectedStyles?: string[],
  available?: string[],
  syncItemSet?: ItemSetReference[],
}

export interface MasterBaseObjectElement {
  elementKey: string,
  type: ElementType,
  asset?: AssetAttribute,
  originX?: string,
  originY?: string,
  top?: number,
  left?: number,
  width?: number,
  height?: number,
  scaleX?: number,
  scaleY?: number,
  flipX?: boolean,
  flipY?: boolean,
  angle?: number,
  skewX?: number,
  skewY?: number,
  cropX?: number,
  cropY?: number,
  crop?: {
    width: number,
    height: number,
    left: number,
    top: number,
  } | null,
  backstage?: any,
  transformMatrix?: [number, number, number, number, number, number],
  imageScaleX?: number,
  imageScaleY?: number,
  imageWidth?: number,
  imageHeight?: number,
  loadGifAsImage?: boolean,
}

export interface MasterElement extends MasterBaseObjectElement {
  originalClipPathObject?: MasterBaseObjectElement,
  originalImageObject?: MasterBaseObjectElement,
}

export interface PagePayloadData {
  objectMap: {
    dataType: "Map";
    value: Array<any>;
  };
  orderArray: string[];
}

export interface InputConvertSvgToPdf {
  svgFilePath: string,
  prefix: string,
  title: string,
  pageNumber: number | string,

  dpi: number,
  // New fields for unflattened PDF
  pageWidth: number;
  pageHeight: number;
  sectionWidth: number;
  sectionHeight: number;
  pageBleed: number;
  pixelsPerInch: number;
  flatten: boolean;
  showBleed?: boolean;
  showTrimMarks?: boolean;
  editorType: EditorType;
}

export interface InputConvertRGBToCMYK {
  prefix: string,
  title: string,
  pageNumber: number | string,
  pdfFilePath: string,
}

export interface CustomAssetMeta extends Omit<AssetMeta, '__typename' | 'thumbnailFilePath' | 'filePath'> {
  thumbnailFilePath: string,
  filePath: string,
}

export type CalculateAndUpdatePageSectionsInput = {
  designPage: GenerateDesignPage,
  assets: CustomAssetMeta[],
  imageVariation: AssetVariation,
}

export type ResultListAssetIdsFromPageSections = {
  elementAssetIds: string[],
  backgroundAssetIds: string[],
}

export interface FinalizeEvent extends Output {
  ExecutionResults: Array<{
    pageId: number,
    pageFilePath: string,
  }>
  orgId: string;
  Payload: string;
}

export type InputViewDesignPageChromium = {
  prefix: string;
  designPage: GenerateDesignPage;
  assets: CustomAssetMeta[];
  showBleed?: boolean;
  showTrimMarks?: boolean;
  scale?: number;
  multiplePerPage?: boolean;
  isPhysical?: boolean;
  displayItemImageInDownload?: boolean;
  isPrintableAreaFullSize?: boolean;
  printableAreaInfo?: {
    width: number;
    height: number;
    left: number;
    top: number;
    angle: number;
  }
  isGenerateThumb?: boolean;
  chunkSize?: {
    width: number,
    height: number,
  },
  canUseBetaVersion?: boolean;
}

export type FileGeneratorInput = {
  pageId: string | number;
  pageWidth: number;
  pageHeight: number;
  sectionWidth: number;
  sectionHeight: number;
  pageBleed: number;
  pixelsPerInch: number;
  pageFormat: PageFormat;
  flatten: boolean;
  scaleToFit: boolean; //this is no longer used in this class. Scale to fit what?
  prefix: string;
  title: string;
  showBleed?: boolean;
  showTrimMarks?: boolean;
  editorType: EditorType;
  pageColumns?: number;
  pageRows?: number;
  sectionIndex?: number;

  // New field for Chromium export
  isChromiumExportPdf?: boolean;
  canUseBetaVersion?: boolean;
  elementsBySection?: Array<MasterElement[]>;
  elements?: MasterElement[];
  printInColor?: boolean;
  
  /**
   * Use optimized PDF export with image compression
   * This creates significantly smaller PDF files (typically 60-80% smaller)
   * by converting opaque images to JPEG and downsampling high-res images
   */
  useOptimizedPdf?: boolean;
  
  /**
   * Options for PDF optimization (only used when useOptimizedPdf is true)
   */
  pdfOptimizationOptions?: OptimizedPdfOptions;
}

export type SvgOptions = {
  exportWidth: number;
  exportHeight: number;
  scale?: number;
  bleedSize: number;
}

export type TrimMarkOptions = {
  x: number;
  y: number;
  widthPdf: number;
  heightPdf: number;
  rotation: number;
}

export type TrimMarkLine = {
  x1: number,
  y1: number,
  x2: number,
  y2: number,
};

export type SVGTagHtml = 'svg' | 'style' | 'head' | 'image' | 'text' | 'textPath' | 'tspan' | 'defs' | 'clipPath';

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
  transform?: string;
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
  sectionIndex?: number;
};

export type SVGImageContent = {
  imageElement: string;
  imageContent: string;
}

export type SVGElementType = 'TEXT' | 'TEXT_CLIP_PATH' | 'IMAGE';

export type SVGElement = {
  type: SVGElementType;
  elementTag: string;
  path: string;
  clippingMaskTag?: string;
  svgImages?: SVGImageContent[];
};

export type TrimMarkPositions = {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export type ExportNewOptions = {
  exportWidth: number;
  exportHeight: number;
  scale: number;
  bleedSize: number;
  showTrimMarks?: boolean;
}

/**
 * Options for optimized PDF export
 * This creates PDFs with significantly smaller file sizes through image optimization
 */
export interface OptimizedPdfOptions {
  /**
   * Enable image optimization in the SVG before PDF conversion (default: true)
   */
  optimizeImages?: boolean;
  
  /**
   * JPEG quality for opaque images (0-100, default: 85)
   * Lower values = smaller files but lower quality
   */
  jpegQuality?: number;
  
  /**
   * Maximum resolution for images in pixels (default: 4096)
   * Images larger than this will be downsampled
   */
  maxImageResolution?: number;
  
  /**
   * Force PNG format for all images, even opaque ones (default: false)
   * Useful when JPEG artifacts are unacceptable
   */
  forcePng?: boolean;
}

export interface InputConvertSvgToPdfOptimized extends InputConvertSvgToPdf {
  /**
   * Optimization options for PDF export
   */
  optimizationOptions?: OptimizedPdfOptions;
}

export interface PdfOptimizationResult {
  pdfFilePath: string;
  originalSvgSize: number;
  optimizedSvgSize: number;
  pdfFileSize: number;
  optimizationStats: {
    imagesOptimized: number;
    jpegConversions: number;
    pngPreserved: number;
    downsampled: number;
    savings: string;
  };
}

