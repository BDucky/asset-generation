import { AssetSubType } from "@shared/API";

export type SvgInfo = {
    svgContent: string,
    isMigration: boolean,
    isConvertToShape: boolean,
    assetSubType: AssetSubType,
}

export type InputGetSvgDims = SvgInfo & {
    orgId: string,
    name: string, // without extension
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
    transform?: string;
};