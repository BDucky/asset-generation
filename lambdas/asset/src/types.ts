import {
  AssetType,
  AssetSubType,
} from "@shared/API";

export type ParamsUploadAsset = {
  Bucket: string;
  Key: string;
  ContentType: string;
  CopySource?: string;
};

export type ParamsCopyAsset = {
  Bucket: string;
  Key: string;
  ContentType: string;
  CopySource: string;
};

export type OriginalFileMetadata = {
  key: string;
  eTag: string;
  checksum: string;
  mimeType: string;
};

export type ResultUploadAsset = {
  result: any;
  data?: Buffer;
  // eslint-disable-next-line @typescript-eslint/ban-types
  metadata: Object;
};

export interface MasterDesignCanvasSettings {
  height: number | string;
  width: number | string;
  transparentCorners?: boolean;
  cornerStrokeColor?: string;
  ppi?: number;
  displayUnit?: string;
}

export interface PayloadDesignData {
  objectMap: {
    dataType: "Map";
    value: any[];
  };
  orderArray: string[];
}

export interface AssetInput {
  assetId: string;
  assetType: AssetType;
  assetSubType: AssetSubType;
  shouldGetContent?: boolean;
  directory?: string;
}

export interface AssetElementInfo {
  assetId: string;
  assetSubType: AssetSubType;
  assetType: AssetType;
  name: string;
  fontFamily: string;
  filePath: string;
  thumbnailFilePath: string;
}


export interface ImageAttributes {
  format: string;
  origWidth: number;
  origHeight: number;
  optimizeWidth: number;
  optimizeHeight: number;
  thumbWidth: number;
  thumbHeight: number;
  fileSize: number;
  scaleX: number;
  scaleY: number;
  delay?: number[];
  frames?: number;
  isMigration?: boolean;
}

export type FontAttributes = {
  fileSize: number;
  fontname: string;
  origFontfamily: string;
  fontfamily: string;
  format: string;
  macstyle?: string|number;
  license?: string;
  italicangle?: string;
  weight?: string;
  source?: string;
  fontversion: number | string;
  glyphs: number;
};

export type WatermarkType = 'IMAGE' | 'TEXT';

export type WatermarkConfig = {
  orgId: string;
  watermarkType: WatermarkType,
  isMigration?: boolean;
  watermarkText?: string;
  isGif?: boolean;
  watermarkUrl?: string;
}
