import { AssetMeta } from "@shared/API";

export type ShapeDetectionResult = {
  type: string;
  confidence: number;
  rotation: number;
};

export type Coordinate = { x: number; y: number };


export type FabricObject = {
  name?: string;
  type: 'image' | 'group' | 'path' | 'textbox' | 'text' | 'i-text' | 'svg' | 'shape';
  originX: "left" | "center" | "right";
  originY: "top" | "center" | "bottom";
  left: number;
  top: number;
  width: number;
  height: number;
  fill: string;
  stroke: null;
  strokeWidth: 0;
  strokeDashArray: null;
  strokeLineCap: "butt" | "round" | "square";
  strokeLineJoin: "miter" | "round" | "bevel";
  strokeMiterLimit: number;
  scaleX: number;
  scaleY: number;
  angle: number;
  flipX: boolean;
  flipY: boolean;
  opacity: number;
  shadow: null | {
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
    affectStroke: boolean;
  };
  shadowWidth: number;
  visible: boolean;
  clipTo: null;
  backgroundColor: string;
  fillRule: string;
  globalCompositeOperation: string;
  transformMatrix?: number[];
  skewX: number;
  skewY: number;
  crossOrigin: string;
  alignX: string;
  alignY: string;
  rx: number;
  ry: number;
  meetOrSlice: string;
  selectable: boolean;
  evented: boolean;
  src: string;
  filters: [];
  resizeFilters: [];
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  lineHeight: number;
  text: string;
  textAlign: string;
  textBackgroundColor: string;
  charSpacing: number;
  minWidth: number;
  splitByGrapheme: boolean;
  underline: boolean;
  overline: boolean;
  linethrough: boolean;
  styles: Record<string, any>;
  path: Array<any>;
  objects: FabricObject[];
  paths: any[];
  lockColor: boolean;
  lockFontSize: boolean;
  lockFont: boolean;
  lockMovementX: boolean;
  lockMovementY: boolean;
  lockRotation: boolean;
  lockScalingFlip: boolean;
  lockScalingX: boolean;
  lockScalingY: boolean;
  lockSkewingX: boolean;
  lockSkewingY: boolean;
  lockUniScaling: boolean;
  hasControls: boolean;
  flip: boolean;
  svgContent?: string;
  indexObject: number;
  pathString?: string;
  clipPath?: FabricObject;
  shapeInfo?: ShapeDetectionResult;
  cropX?: number | null;
  cropY?: number | null;
  cropWidth?: number | null;
  cropHeight?: number | null;
}

export type ImportPageDesignData = {
  pageWidth: number;
  pageHeight: number;
  objects: FabricObject[];
  backgroundColor?: string;
}

export type ImportDesignData = {
  s3eTag: string;
  designName: string;
  pages: ImportPageDesignData[];
  checksum: string;
  setId?: string;
}

export type DataInfoConvertToMasterElement = {
  designName: string;
  pageId: number;
  sectionPageWidth: number;
  sectionPageHeight: number;
  sectionIndex: number;
  objects: FabricObject[];
  assetBySrc: AssetBySrc;
  backgroundColor?: string;
}

export interface CustomAssetMeta extends Omit<AssetMeta, '__typename' | 'thumbnailFilePath' | 'filePath'> {
  thumbnailFilePath: string,
  filePath: string,
  uploading?: number,
  invalid?: boolean,
  error?: string,
  eTag?: string,
  checksum?: string,
}

export enum AssetUploadStatusMessage {
  DUPLICATE_ASSET_UPLOADED = 'Duplicate Asset Uploaded',
  UNABLE_TO_PROCESS_ASSET = 'Unable To Process Asset',
}

export type ResultPusherAssetUpload = {
  asset: CustomAssetMeta,
  status?: { code: 200 | 409 | 415, message?: AssetUploadStatusMessage },
};

export type TextObject = {
  text: string,
  styles: Record<string, any>,
  left: number,
  top: number,
  angle: number,
  opacity: number,
  indexObject: number,
  width: number,
  height: number,
  right: number,
  matrix: number[],	
  stroke: string | null,
  strokeWidth: number | null,
  strokeDashArray: number[] | null,
}

export type TextGroupByStyle = {
  lines: Array<TextObject[]>,
  textAlign: string,
}

export type LessInfoCorjlAsset = {
  assetId: string;
  filePath: string;
  attributes: {
    shapeSubType?: string;
    origWidth: number;
    origHeight: number;
    optimizeWidth: number;
    optimizeHeight: number;
    scaleX: number;
    scaleY: number;
    fontFamily: string;
    numberOfColors?: number;
    colors?: string[];
  };
  name: string;
  filename: string;
  isShape?: boolean;
  originFontFamily?: string;
}

export type AssetBySrc = Record<string, LessInfoCorjlAsset>