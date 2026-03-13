import type { Metadata } from 'sharp';
import { AssetSubType } from '@shared/API';
import { MetaDataUploadAsset } from '@shared/types';

export type ParamsUploadAsset = {
  Bucket: string;
  Key: string;
  ContentType: string;
  CopySource?: string;
};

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

export interface SvgAttributes extends ImageAttributes {
  numberOfColors: number;
  colors: string[];
  svgHasGroups?: boolean;
}

export type GraphQLResult<T> = {
  data: T;
};

export type WatermarkConfig = {
  orgId: string;
  watermarkType: 'IMAGE' | 'TEXT';
  isMigration?: boolean;
  watermarkText?: string;
  isGif?: boolean;
  watermarkUrl?: string;
};

export interface SvgMetadata extends Metadata {
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  size: number;
}

export type SvgToPngInput = {
  s3Info: {
    s3Key: string;
    eTag: string;
    bucket: string;
    destinationBucket: string;
    originalMetadata: MetaDataUploadAsset;
  };
  asset: {
    checksum: string;
    svgContainText?: boolean;
    assetSubType: AssetSubType;
    shapeSubType: string | undefined;
  };
  assetVariation: {
    thumbKey: string;
    optimizedKey: string;
    originalToKey: string;
    watermarkedKey?: string;
  };
  configs?: {
    forceUsePuppeteer?: boolean;
  }
};

export type ListColorsFromSVG = {
  colors: string[];
  colorInfo: {
    hasColorFromFilter?: boolean;
  } | undefined;
};