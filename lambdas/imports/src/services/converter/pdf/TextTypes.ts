import { TextObject as BaseTextObject } from '@imports/types';

/**
 * Extended TextObject with all properties needed for PDF text processing
 */
export interface ExtendedTextObject extends BaseTextObject {
  fontFamily: string;
  fontSize: number;
  fill: string;
  scaleX: number;
  scaleY: number;
  charSpacing: number;
  underline: boolean;
  linethrough: boolean;
  overline: boolean;
  fontWeight: string;
  fontStyle: string;
  textAlign: string;
  lineHeight: number;
  textBackgroundColor?: string;
}

/**
 * Text line with style information
 */
export interface TextLine {
  textString: string;
  lineStyle: {
    fontFamily: string;
    fontSize: number;
    fill: string;
    fontWeight: string;
    fontStyle: string;
  };
  lines: ExtendedTextObject[];
}

/**
 * Extended TextGroupByStyle for internal use
 */
export interface ExtendedTextGroupByStyle {
  key: string;
  textString: string;
  lineStyle: {
    fontFamily: string;
    fontSize: number;
    fill: string;
    fontWeight: string;
    fontStyle: string;
  };
  lines: ExtendedTextObject[];
}