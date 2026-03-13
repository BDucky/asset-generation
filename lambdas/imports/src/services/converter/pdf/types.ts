import { fabric } from 'fabric';

export type ObjectPdf = {
  bmode: string;
  ca: number;
  cpth: any;
  font: {
    Tf: string;
    Tfs: number;
    Tm: number[];
    Tmode: number;
  };
  pth: any;
  SMask: any;
  colr: any;
  lwidth: number;
  CA: number;
  ctm: number[];
  lcap: number;
  ljoin: number;
  mlimit: number;
  dash: number[];
  Tm: number[];
  dashArray: number[];
  COLR: any;
};

export type ProcessImageClippingParams = {
  imageObjectPdf: ObjectPdf;
  imageLeft: number;
  imageTop: number;
  imageWidth: number;
  imageHeight: number;
};

export type CropInfo = {
  cropX: number;
  cropY: number;
  clipPathLeft: number;
  clipPathTop: number;
  cropWidth: number;
  cropHeight: number;
};

export type ClipPathResult = {
  clipPath: fabric.Path | null;
  cropInfo: CropInfo | null;
} | null;

export type PathGroup = {
  [key: string]: fabric.Path[];
};

export type BoundingBox = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export type GradientInfo = {
  typ: string;
  mat?: number[];
  crds?: number[];
  stops?: any[];
};

export type ColorInfo = {
  r?: number;
  g?: number;
  b?: number;
  k?: number;
};