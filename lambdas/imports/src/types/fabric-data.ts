export interface FabricGradient {
  gradientTransform?: number[];
  deg: number;
  colorStops: Array<{ offset?: number; color: string; opacity: number }>;
  gradientUnits: 'percentage' | 'pixels';
  type: 'linear' | 'radial';
}

export interface FabricPattern {
  repeat?: string;
  offsetX?: number;
  offsetY?: number;
  crossOrigin?: '' | 'anonymous' | 'use-credentials';
  patternTransform?: number[];
  source: string | HTMLImageElement;
}

export interface FabricCurvedText {
  enabled?: boolean;
  type: 'arc' | 'circle';
  degrees: number;
  position: 'UP' | 'DOWN';
  path?: string;
}

export interface FabricShadow {
  color?: string;
  blur?: number;
  offsetX?: number;
  offsetY?: number;
  affectStroke?: boolean;
  nonScaling?: boolean;
}

export interface FabricPoint {
  x: number;
  y: number;
  type: string;
}

export type BackgroundType = 'image' | 'color';

export type BackgroundBehavior = 'fill-canvas' | 'tile-image' | 'crop-to-fill' | 'stretch-to-fit' | 'center';

export type FabricElementType =
  | 'textbox'
  | 'image'
  | 'svg'
  | 'shape'
  | 'line-shape'
  | 'clipping-mask'
  | 'clipping-text'
  | 'background'
  | 'group'
  | 'gif';

export type FabricElementActionType =
  | 'drag'
  | 'scale'
  | 'resizing'
  | 'scaleX'
  | 'scaleY'
  | 'skewX'
  | 'skewY'
  | 'rotate'
  | 'textChange'
  | 'textChangeSelection'
  | 'restore'
  | 'groupUpdate'
  | 'clippingMask'
  | 'clippingText'
  | 'curvedText';

export interface FabricObject {
  type: FabricElementType;
  sectionIndex?: number;
  originX?: string;
  originY?: string;
  top?: number;
  left?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  flipX?: boolean;
  flipY?: boolean;
  opacity?: number;
  angle?: number;
  skewX?: number;
  skewY?: number;
  fill?: string | number;
  globalCompositeOperation?: string;
  stroke?: string | null;
  strokeWidth?: number;
  strokeDashArray?: number[] | null;
  shadow?: FabricShadow | string;
  transformMatrix?: any[];
  selectable: boolean;
  visible: boolean;
  perPixelTargetFind?: boolean;
  dirty?: boolean;
  name?: string;
  data?: any;
  fontSize?: number;
  gradient?: FabricGradient;
  pathWidth?: number;
  resizeAsImage?: boolean;
  cropX?: number | null;
  cropY?: number | null;
}

export interface FabricSection extends Omit<FabricObject, 'type' | 'visible' | 'selectable'> {
  section: number;
  left: number;
  top: number;
  width: number;
  height: number;
  sectionWidth: number;
  sectionHeight: number;
  background: {
    top: number;
    left: number;
    width: number;
    height: number;
  };
}

export interface FabricGroup extends FabricObject {
  type: 'group';
  _objects?: FabricObject[];
}

export interface FabricTextbox extends FabricObject {
  type: 'textbox';
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  underline?: boolean;
  overline?: boolean;
  linethrough?: boolean;
  textAlign?: string;
  fontStyle?: string;
  lineHeight?: number;
  superscript?: { size: number; baseline: number };
  subscript?: { size: number; baseline: number };
  stroke?: string | null;
  strokeDashArray?: number[] | null;
  shadow?: FabricShadow | string;
  charSpacing?: number;
  styles?: any;
  deltaY?: number;
  text?: string;
  placeholder?: string;
  src?: string;
  selectionStart?: number;
  selectionEnd?: number;
  selected?: boolean;
  isEditing?: boolean;
  editable?: boolean;
  curved?: FabricCurvedText;
  resizeAsImage?: boolean;
  bulletStyles?: { [key: number]: { type: 'ordered' | 'bulleted'; level: number } | undefined };
  wrapText?: boolean;
  autoWrapText?: boolean;
  outsideEditing?: boolean;
}

export interface FabricBaseFilter {
  type?: string;
  saturation?: number;
  brightness?: number;
  rotation?: number; // hue filter
  contrast?: number;
  sepia?: number;
  grayscale?: number;
  blackwhite?: number;
  blur?: number;
  blurEdge?: boolean;
}

export interface FabricImage extends FabricObject {
  type: 'image';
  src?: string;
  crossOrigin?: string;
  cropX?: number | null;
  cropY?: number | null;
  corjlFilters?: FabricBaseFilter[];
  outerGlow?: fabric.Shadow;
}

export interface FabricGif extends FabricObject {
  type: 'gif';
  src?: string;
}

export interface FabricBackground extends FabricObject {
  type: 'background';
  typeBackground?: BackgroundType;
  behavior?: BackgroundBehavior;
  tileSize?: number;
  fill?: string | number;
  transparent?: boolean;
  src?: string;
  crossOrigin?: string;
  corjlFilters?: FabricBaseFilter[];
  outerGlow?: fabric.Shadow;
  crop?: {
    width: number;
    height: number;
    left: number;
    top: number;
  } | null;
  noImage?: boolean;
}

export interface FabricClippingMask extends Omit<FabricImage, 'type'> {
  type: 'clipping-mask';
  src?: string;
  originalImageObject?: any;
  originalClipPathObject?: any;
  clippingPath?: any;
  originalText?: string;
  isCreateFirst?: boolean;
  isClipping?: boolean;
  fontload?: Promise<void>;
  tileImageOption?: {
    enabled: boolean;
    value: number;
  };
  indexImage?: number;
  indexClipPath?: number;
  isLocked?: boolean;
  canReplaceImage?: boolean;
}

export interface CropInfo {
  imageTop: number;
  imageLeft: number;
  imageCropX: number;
  imageCropY: number;
  imageScaleX: number;
  imageScaleY: number;
  imageWidth: number;
  imageHeight: number;
}

export interface FabricClippingText extends Omit<FabricTextbox, 'type'> {
  type: 'clipping-text';
  originalClipPathObject?: any;
  fontload?: Promise<void>;
  isCreateFirst?: boolean;
  isClipping?: boolean;
  tileImageOption?: {
    enabled: boolean;
    value: number;
  };
  cropX?: number;
  cropY?: number;
  indexImage?: number;
  indexClipPath?: number;
  isLocked?: boolean;
  canReplaceImage?: boolean;
  corjlFilters?: FabricBaseFilter[];
}

export interface FabricShape extends Omit<FabricImage, 'type'> {
  type: 'shape';
}
export interface FabricLineShape extends Omit<FabricImage, 'type'> {
  type: 'line-shape';
}

export type FabricElement =
  | FabricImage
  | FabricGroup
  | FabricTextbox
  | FabricClippingMask
  | FabricClippingText
  | FabricShape
  | FabricLineShape
  | FabricBackground
  | FabricGif;

export interface FabricCanvas {
  type?: string;
  version: string;
  canvasWidth: number | string;
  canvasHeight: number | string;
  objects: FabricElement[];
  fireRightClick?: boolean;
  perPixelTargetFind?: boolean;
  preserveObjectStacking?: boolean;
  selection?: boolean;
  stopContextMenu?: boolean;
  targetFindTolerance?: number;
  targets?: Array<Record<string, unknown>>;
}

export interface RulerSettings {
  enable: boolean;
  position: 'inside' | 'outside';
  margin: number;
  size: number;
  fontFamily: string;
  fontSize: number;
  width: number;
  height: number;
  ppi: number;
  unit: 'pixels' | 'inches' | 'centimeters' | 'millimeters';
}
