export type MetaDataUploadWaterMark = {
  user_id: string;
  org_id: string;
};

export type WatermarkSettings = {
  overlayWatermarkFilename?: string;
  overlayWatermarkPath?: string;
  disableOverlayWatermark?: boolean;
  useCustomOverlayWatermark?: boolean;
  disableEmbeddedImageWatermarks?: boolean;
  imageWatermarkFilename?: string;
  imageWatermarkPath?: string;
};

export enum WatermarkType {
  OVERLAY = 'OVERLAY',
  IMAGE = 'IMAGE',
}

export type GraphQLResult<T> = {
  data: T;
};
