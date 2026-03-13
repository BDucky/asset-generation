import {
  FabricObject,
  FabricGroup,
  FabricTextbox,
  FabricImage,
  FabricBackground,
  FabricElementType,
  FabricShadow,
  FabricGradient,
  FabricPattern,
  FabricCurvedText,
  FabricClippingMask,
  FabricClippingText,
  BackgroundBehavior,
  FabricSection,
  FabricBaseFilter,
} from './fabric-data';

export type ElementKey = string;
export type AssetId = string;

export type ElementAlignDirection = 'top' | 'right' | 'bottom' | 'left' | 'horizontally' | 'vertically' | 'center';

export interface BackstageElementAttributes {
  enabled?: boolean;
}

export interface MasterShadowElement extends BackstageElementAttributes, FabricShadow {
  angle?: number;
  distance?: number;
}

export interface MasterOuterGlowElement extends BackstageElementAttributes, FabricShadow {}

export interface MasterStrokeElement extends BackstageElementAttributes {
  width: number;
  color: string;
  opacity: number;
}
export interface MasterGradientElement extends BackstageElementAttributes, FabricGradient {}

export interface MasterPatternElement extends BackstageElementAttributes, FabricPattern {}

export interface MasterFilterElement extends BackstageElementAttributes {
  value?: string | number;
  transparent?: boolean;
}

export interface MasterFillElement extends BackstageElementAttributes {
  value?: string | number;
  transparent?: boolean;
  opacity?: number;
}

export interface MasterRoundedElement extends BackstageElementAttributes {
  value: number;
}

export interface MasterElementToggleOption extends BackstageElementAttributes {
  value: number;
}

export interface MasterFilterBlurElement extends MasterFilterElement {
  blurEdge?: boolean;
}

export interface MasterCurvedElement extends BackstageElementAttributes, FabricCurvedText {}

export interface MasterClipPathElement {
  elementKey: string;
}

export interface MasterCorjl1StylesElement extends BackstageElementAttributes {
  fontFileInfo?: {
    unitsPerEm: number;
    ascender: number;
    descender: number;
  };
  styleExtends?: {
    scaleX?: number;
    scaleY?: number;
    angle?: number;
    skewX?: number;
    skewY?: number;
    matrix?: string;
    originX?: string;
    originY?: string;
  };
  textLines?: string[];
}

// eslint-disable-next-line no-use-before-define
export interface BackstageElement
  extends Omit<MasterElement, 'elementKey' | 'stroke' | 'type' | 'selectable' | 'visible' | 'opacity' | 'fill'> {
  shadow?: MasterShadowElement;
  stroke?: MasterStrokeElement;
  gradient?: MasterGradientElement;
  pattern?: MasterPatternElement;
  saturation?: MasterFilterElement;
  brightness?: MasterFilterElement;
  contrast?: MasterFilterElement;
  sepia?: MasterFilterElement;
  grayscale?: MasterFilterElement;
  blackwhite?: MasterFilterElement;
  hue?: MasterFilterElement;
  blur?: MasterFilterBlurElement;
  curved?: MasterCurvedElement;
  outerGlow?: MasterOuterGlowElement;
  opacity?: MasterFilterElement;
  rotation?: MasterFilterElement;
  roundedCorners?: MasterRoundedElement;
  fill?: MasterFillElement;
  clipPath?: MasterClipPathElement;
  corjl1Styles?: MasterCorjl1StylesElement;
}

export type MasterElementSubType =
  | 'line'
  | 'rectangle'
  | 'circle'
  | 'triangle'
  | 'heart'
  | 'five-point-star'
  | 'six-point-star'
  | 'bang'
  | 'paw-print'
  | 'arrow'
  | 'gem'
  | 'diamond-cards'
  | 'diamond-gem'
  | 'tag'
  | 'quatrefoil'
  | 'arch'
  | 'ellipse'
  | 'rect'
  | 'polyline'
  | 'polygon'
  | 'path';

export interface ItemSetReference {
  itemType: string;
  setId: string;
  setType: string;
}

export interface AssetAttribute {
  selected?: string,
  originFontFamily?: string,
  selectedStyles?: string[],
  available?: string[],
  syncItemSet?: ItemSetReference[],
}

export interface ElementAttributes {
  [attribute: string]: {
    value?: any;
    availableValues?: any[];
    syncItemSet?: ItemSetReference;
  };
}

export interface MasterAttributeSettings {
  [attribute: string]: {
    minimumValue?: number;
    maximumValue?: number;
    availableValues?: string[];
    syncItemSet?: ItemSetReference;
  };
}

export type MasterTextProtectionSettings = {
  requireText?: boolean,
  lockSize?: boolean,
  lockColor?: boolean,
  lockFont?: boolean,
  lockText?: boolean,
  lockStyle?: boolean,
  lockResizeAsImage?: boolean,
  lockMulticolor?: boolean,
  allowCustomerBold?: boolean,
  allowCustomerItalic?: boolean,
  allowCustomerUnderline?: boolean,
  lockCustomerSize?: boolean,
  lockCustomerStyle?: boolean,
  customerHiddenLayers?: boolean,
  minimumRequiredCharacter?: {
    enabled: boolean,
    value: number,
  },
  maximumRequiredCharacter?: {
    enabled: boolean,
    value: number,
  },
};

export type MasterImageProtectionSettings = {
  replaceWithDesignatedImages?: boolean,
  replaceWithUploadImages?: boolean,
  lockCustomerSize?: boolean,
  lockCustomerStyle?: boolean,
  customerHiddenLayers?: boolean,
};


export type MasterElementSettings = MasterImageProtectionSettings | MasterTextProtectionSettings;

export type MasteElementProtection = {
  attributeSettings?: MasterAttributeSettings;
  elementSettings?: MasterElementSettings;
};

export interface LinkedElements {
  linkedElement: ElementKey[];
  elementAttributes: ElementAttributes;
}

export type CorjlFilters = FabricBaseFilter;

export interface HighlightPlugins {
  position?: boolean;
  transform?: boolean;
}

export interface MasterBaseObjectElement {
  elementKey: ElementKey;
  name?: string;
  fillAttributes?: {
    available: string[];
  };
  freeze?: 'frozen' | 'frozenDeletable';
  hideInDownload?: boolean;
  alwaysOnTop?: boolean;
  backstage?: BackstageElement;
  asset?: AssetAttribute;
  orderArray?: string[];
  isMakeClippingMask?: boolean;
  isPreviewClippingMask?: boolean;
  groupId?: string;
  lockAspectRatio?: boolean;
  lockWeight?: boolean;
  lockItalic?: boolean;
  highlightPlugins?: HighlightPlugins;
  protection?: MasteElementProtection;
  transparent?: boolean;
  clipPath?: MasterClipPathElement;
  corjl1Styles?: MasterCorjl1StylesElement;
  lockByDesigner?: boolean;
  lockByCustomer?: boolean;
  minimumRequiredCharacter?: MasterElementToggleOption;
  maximumRequiredCharacter?: MasterElementToggleOption;
  customerHiddenLayers?: boolean;
}

export type RangeType = 'fabric' | 'textarea';

export interface MasterTextboxElement extends FabricTextbox, MasterBaseObjectElement {
  uppercase?: boolean;
  originalText?: string;
  textLines?: string[];
  selectedText?: {
    type?: RangeType;
    start: number;
    end: number;
    lineStart: number;
    lineEnd: number;
    selectionStart: number;
    selectionEnd: number;
  };
}

export interface MasterImageElement extends FabricImage, MasterBaseObjectElement {}

export interface MasterGifElement extends Omit<FabricImage, 'type'>, MasterBaseObjectElement {
  type: 'gif';
  frames?: number;
  delay?: number[];
  thumbnailFilePath?: string;
}

export interface MasterShapeElement extends Omit<FabricImage, 'type'>, MasterBaseObjectElement {
  type: 'shape';
  subType?: MasterElementSubType;
}

export interface MasterLineShapeElement extends Omit<FabricImage, 'type'>, MasterBaseObjectElement {
  type: 'line-shape';
}
export interface SVGColor {
  color: string;
  isTransparent?: boolean;
  isDeleted?: boolean;
}
export interface MasterSvgElement extends Omit<FabricImage, 'type'>, MasterBaseObjectElement {
  type: 'svg';
  numberOfColors?: number | undefined;
  colors?: (string | SVGColor)[];
  svgCorrectDims?: {
    width: number;
    height: number;
  };
}

export interface BackgroundImageConfig {
  assetId: string;
  behavior: BackgroundBehavior;
  tileSize?: number;
  crop?: {
    width: number;
    height: number;
    left: number;
    top: number;
  };
}

export interface MasterBackgroundElement extends MasterBaseObjectElement, FabricBackground {
  assetConfigs: BackgroundImageConfig[];
  showEditing?: boolean;
}

export interface MasterGroupElement extends FabricGroup, MasterBaseObjectElement {
  orderArray: string[];
  // eslint-disable-next-line no-use-before-define
  objects?: MasterElement[];
}

export type ImageCrop = {
  x: number,
  y: number,
  width: number,
  height: number,
}

export type ImageViewport = {
  x: number,
  y: number,
  width: number,
  height: number,
}

export type OriginalClipPathObject = {
  elementKey: ElementKey,
  type: string,
  asset?: AssetAttribute,
  width?: number,
  height?: number,
  angle?: number,
  scaleX?: number,
  scaleY?: number,
  corjlFilters?: FabricBaseFilter[],
  sectionIndex?: number,
  left?: number,
  top?: number,
}

export interface MasterClippingMaskElement extends Omit<FabricClippingMask, 'type' | 'src'>, MasterBaseObjectElement {
  type: 'clipping-mask';
  tileImageOption?: {
    enabled: boolean,
    value: number,
  },
  imageAngle?: number,
  imageCanvasScale?: number,
  imageViewport?: ImageViewport,
  imageCrop?: ImageCrop,
  src?: string,
  imageFlipX?: boolean,
  imageFlipY?: boolean,
  initialImageSize?: {
    width: number,
    height: number,
  },
}

export interface MasterClippingTextElement extends FabricClippingText, Omit<MasterTextboxElement, 'type' | 'src' | 'cropX' | 'cropY'>, MasterBaseObjectElement {
  type: 'clipping-text',
  textElementKey?: string,
  tileImageOption?: {
    enabled: boolean,
    value: number,
  },
  imageAngle?: number,
  imageViewport?: {
    x: number,
    y: number,
    width: number,
    height: number,
  },
  imageCrop?: {
    x: number,
    y: number,
    width: number,
    height: number,
  },
  initialImageSize?: {
    width: number,
    height: number,
  },
}

export interface MasterSectionElement extends FabricSection {
  edges?: Array<'top' | 'left' | 'right' | 'bottom'>;
}

export type MasterElement =
  | MasterGroupElement
  | MasterTextboxElement
  | MasterImageElement
  | MasterBackgroundElement
  | MasterClippingMaskElement
  | MasterClippingTextElement
  | MasterShapeElement
  | MasterLineShapeElement
  | MasterSvgElement
  | MasterGifElement;

export type MasterElementType = FabricElementType;

export type MasterElementTypeAvailable =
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

export type ElementType<T> = T extends 'textbox'
  ? MasterTextboxElement
  : T extends 'image'
  ? MasterImageElement
  : T extends 'svg'
  ? MasterImageElement
  : T extends 'background'
  ? MasterBackgroundElement
  : T extends 'clipping-mask'
  ? MasterClippingMaskElement
  : T extends 'clipping-text'
  ? MasterClippingTextElement
  : T extends 'shape'
  ? MasterShapeElement
  : T extends 'line-shape'
  ? MasterLineShapeElement
  : T extends 'svg'
  ? MasterSvgElement
  : T extends 'group'
  ? MasterGroupElement
  : T extends 'gif'
  ? MasterGifElement
  : never;

export type MasterElementProperty = keyof MasterElement;

export interface ToggleElementAttributeEvent {
  elementKey: ElementKey;
  field: MasterElementProperty;
}

export interface CorjlEventOptions {
  target: FabricObject;
  action: string;
  highlightPlugins?: HighlightPlugins;
}

// needed to handle Type 'boolean' is not assignable to type 'never'.ts(2322) error
// when trying to assign 'any' to a boolean
// https://github.com/microsoft/TypeScript/issues/31663
export type MasterAttributeTypes = undefined | number | string | boolean | Record<string, unknown> | Array<any> | object;

export interface ElementAttributeAction {
  field: MasterElementProperty;
  value: MasterAttributeTypes;
  ignoreUndefined?: boolean;
}

export interface ElementAttributesEvent {
  elementKey: ElementKey;
  actions: ElementAttributeAction[];
}

export interface BulkUpdateElementEvent {
  elementKeys: ElementKey[];
  actions: ElementAttributeAction[];
}

export interface BulkDeleteElementEvent {
  elementKeys: ElementKey[];
  groupId?: string;
}

type TNonFunctionPropertyNames<T> = {
  [K in keyof T]: T[K] extends Promise<void> ? never : K;
}[keyof T];

export type TClassProperties<T> = Pick<T, TNonFunctionPropertyNames<T>>;

export interface ElementData {
  elementKey: string;
  data: Partial<MasterElement>;
}

export interface UpdateElementEvent {
  elements: ElementData[];
}
export interface ElementTextAttributeAction {
  field: keyof MasterTextboxElement;
  value: any;
}

// todo: We need to fix these so we don't use 'any'
export interface ElementTextAttributesEvent {
  elementKey: ElementKey;
  actions: ElementTextAttributeAction[];
}

export interface ElementImageAttributeAction {
  field: keyof MasterImageElement;
  value: any;
}

export interface ElementImageAttributesEvent {
  elementKey: ElementKey;
  actions: ElementImageAttributeAction[];
}

export interface ElementSvgAttributeAction {
  field: keyof MasterSvgElement;
  value: any;
}

export interface ElementSvgAttributesEvent {
  elementKey: ElementKey;
  actions: ElementSvgAttributeAction[];
}

export interface ElementBackgroundAttributeAction {
  field: keyof MasterBackgroundElement;
  value: any;
}

export interface ElementBackgroundAttributesEvent {
  elementKey: ElementKey;
  actions: ElementBackgroundAttributeAction[];
}

export interface ElementPathAttributeAction {
  field: keyof MasterImageElement;
  value: any;
}

export interface ElementPathAttributesEvent {
  elementKey: ElementKey;
  actions: ElementPathAttributeAction[];
}


export interface MasterPageStorage {
  objectMap: Map<string, MasterElement>;
  orderArray: ElementKey[];
}
