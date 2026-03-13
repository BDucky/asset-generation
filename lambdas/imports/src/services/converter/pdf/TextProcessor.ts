import { fabric } from 'fabric';
import { ObjectPdf } from './types';
import { GeometryUtils } from './GeometryUtils';
import { ColorUtils } from './ColorUtils';
import { ExtendedTextObject, TextLine, ExtendedTextGroupByStyle } from './TextTypes';

export interface TextGroup {
  [key: string]: ExtendedTextObject[];
}

export class TextProcessor {
  private static readonly POSITION_TOLERANCE = 5;
  private static readonly LINE_HEIGHT_TOLERANCE = 10;
  private static readonly ADJACENT_TEXT_TOLERANCE = 20;

  /**
   * Get font family name, handling fallbacks
   */
  static getFontFamily(fontName: string, defaultFont: string): string {
    if (!fontName) {
      return defaultFont;
    }

    const parts = fontName.split('+');
    const actualFontName = parts.length > 1 ? parts[1] : fontName;

    const [baseName] = actualFontName.split('-');
    return baseName || defaultFont;
  }

  /**
   * Create text object from PDF text data
   */
  static createTextObject(
    objectPdf: ObjectPdf,
    str: string,
    defaultFont: string
  ): ExtendedTextObject | null {
    // Check for empty or invisible text
    const charCode = str.charCodeAt(0);
    if (str.length === 0 || (str.length === 1 && (charCode === 0 || charCode === 8203))) {
      return null;
    }

    // Check for invisible text color
    const textColor = ColorUtils.getColor(objectPdf.colr, objectPdf.ca);
    if (ColorUtils.isInvisible(textColor)) {
      return null;
    }

    const fontFamily = this.getFontFamily(objectPdf.font.Tf, defaultFont);
    const fontSize = objectPdf.font.Tfs;
    const matrix = objectPdf.font.Tm;
    const angle = GeometryUtils.getAngleFromMatrix(matrix);

    return {
      text: str,
      left: GeometryUtils.parseFloat(matrix[4]),
      top: GeometryUtils.parseFloat(matrix[5]),
      fontFamily,
      fontSize,
      fill: textColor || 'black',
      angle,
      scaleX: Math.sqrt(matrix[0] * matrix[0] + matrix[1] * matrix[1]),
      scaleY: Math.sqrt(matrix[2] * matrix[2] + matrix[3] * matrix[3]),
      opacity: objectPdf.ca,
      charSpacing: 0,
      underline: false,
      linethrough: false,
      overline: false,
      fontWeight: 'normal',
      fontStyle: 'normal',
      stroke: null,
      strokeWidth: null,
      textAlign: 'left',
      lineHeight: 1.16,
      textBackgroundColor: undefined,
      styles: {},
      width: 0,
      height: 0,
      right: 0,
      matrix: matrix,
      indexObject: 0,
      strokeDashArray: null
    };
  }

  /**
   * Check if text is duplicate at the same position
   */
  static isDuplicateText(
    existingTexts: ExtendedTextObject[],
    newText: ExtendedTextObject,
    tolerance: number = this.POSITION_TOLERANCE
  ): boolean {
    for (const existing of existingTexts) {
      const topDiff = Math.abs(existing.top - newText.top);
      const leftDiff = Math.abs(existing.left - newText.left);

      if (topDiff <= tolerance && leftDiff <= tolerance) {
        if (existing.text === newText.text) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Group texts by style for better organization
   */
  static groupTextsByStyle(textGroups: TextGroup): ExtendedTextGroupByStyle[] {
    const groupedTexts: ExtendedTextGroupByStyle[] = [];

    for (const keyText in textGroups) {
      const texts = textGroups[keyText];
      if (texts.length === 0) continue;

      const textLines = this.groupTextsIntoLines(texts);
      if (textLines.lines.length > 0) {
        groupedTexts.push({
          key: keyText,
          ...textLines
        });
      }
    }

    return groupedTexts;
  }

  /**
   * Group text objects into lines based on position
   */
  private static groupTextsIntoLines(texts: ExtendedTextObject[]): TextLine {
    const textLine: TextLine = {
      textString: '',
      lineStyle: {
        fontFamily: 'Arial',
        fontSize: 12,
        fill: 'black',
        fontWeight: 'normal',
        fontStyle: 'normal'
      },
      lines: []
    };

    if (texts.length === 0) return textLine;

    // Sort texts by position (top, then left)
    const sortedTexts = [...texts].sort((a, b) => {
      const topDiff = a.top - b.top;
      if (Math.abs(topDiff) > this.LINE_HEIGHT_TOLERANCE) {
        return topDiff;
      }
      return a.left - b.left;
    });

    let currentLine: ExtendedTextObject[] = [];
    let currentLineTop = sortedTexts[0].top;
    let lastTextRight = sortedTexts[0].left;

    for (let i = 0; i < sortedTexts.length; i++) {
      const text = sortedTexts[i];
      const isNewLine = Math.abs(text.top - currentLineTop) > this.LINE_HEIGHT_TOLERANCE;

      if (isNewLine && currentLine.length > 0) {
        // Process current line
        const mergedText = this.mergeTextLine(currentLine);
        textLine.lines.push(mergedText);

        // Start new line
        currentLine = [text];
        currentLineTop = text.top;
        lastTextRight = text.left + this.getTextWidth(text);
      } else {
        // Check if text is adjacent
        const gap = text.left - lastTextRight;
        if (gap > this.ADJACENT_TEXT_TOLERANCE) {
          // Add space if there's a gap
          const spaceCount = Math.round(gap / (text.fontSize * 0.25));
          const lastText = currentLine[currentLine.length - 1];
          if (lastText) {
            lastText.text += ' '.repeat(Math.max(1, spaceCount));
          }
        }

        currentLine.push(text);
        lastTextRight = text.left + this.getTextWidth(text);
      }
    }

    // Process last line
    if (currentLine.length > 0) {
      const mergedText = this.mergeTextLine(currentLine);
      textLine.lines.push(mergedText);
    }

    // Combine all lines into final text string
    textLine.textString = textLine.lines.map(line => line.text).join('\n');

    // Get common style from first text
    if (textLine.lines.length > 0) {
      const firstLine = textLine.lines[0];
      textLine.lineStyle = {
        fontFamily: firstLine.fontFamily,
        fontSize: firstLine.fontSize,
        fill: firstLine.fill,
        fontWeight: firstLine.fontWeight,
        fontStyle: firstLine.fontStyle
      };
    }

    return textLine;
  }

  /**
   * Merge text objects in a line into single text
   */
  private static mergeTextLine(texts: ExtendedTextObject[]): ExtendedTextObject {
    if (texts.length === 1) {
      return texts[0];
    }

    const firstText = texts[0];
    const mergedText = { ...firstText };
    mergedText.text = texts.map(t => t.text).join('');

    // Calculate styles for different parts
    const styles: any = {};
    let charIndex = 0;

    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      const textLength = text.text.length;

      // Only add style if different from base style
      for (let j = 0; j < textLength; j++) {
        const styleKey = `${0}:${charIndex + j}`;
        const charStyle: any = {};

        if (text.fontFamily !== firstText.fontFamily) {
          charStyle.fontFamily = text.fontFamily;
        }
        if (text.fontSize !== firstText.fontSize) {
          charStyle.fontSize = text.fontSize;
        }
        if (text.fill !== firstText.fill) {
          charStyle.fill = text.fill;
        }
        if (text.fontWeight !== firstText.fontWeight) {
          charStyle.fontWeight = text.fontWeight;
        }
        if (text.fontStyle !== firstText.fontStyle) {
          charStyle.fontStyle = text.fontStyle;
        }

        if (Object.keys(charStyle).length > 0) {
          styles[styleKey] = charStyle;
        }
      }

      charIndex += textLength;
    }

    mergedText.styles = styles;
    return mergedText;
  }

  /**
   * Estimate text width based on font size and character count
   */
  private static getTextWidth(text: ExtendedTextObject): number {
    // Rough estimation: average character width is about 0.5 * fontSize
    return text.text.length * text.fontSize * 0.5 * (text.scaleX || 1);
  }

  /**
   * Create fabric.Text object from TextObject
   */
  static createFabricText(textObj: ExtendedTextObject): fabric.Text {
    const text = new fabric.Text(textObj.text, {
      left: textObj.left,
      top: textObj.top,
      fontFamily: textObj.fontFamily,
      fontSize: textObj.fontSize,
      fill: textObj.fill,
      angle: textObj.angle,
      scaleX: textObj.scaleX,
      scaleY: textObj.scaleY,
      opacity: textObj.opacity,
      charSpacing: textObj.charSpacing * 1000, // fabric uses different units
      underline: textObj.underline,
      linethrough: textObj.linethrough,
      overline: textObj.overline,
      fontWeight: textObj.fontWeight,
      fontStyle: textObj.fontStyle as "italic" | "oblique" | "normal" | undefined,
      stroke: textObj.stroke || undefined,
      strokeWidth: textObj.strokeWidth || undefined,
      textAlign: textObj.textAlign,
      lineHeight: textObj.lineHeight,
      textBackgroundColor: textObj.textBackgroundColor
    });

    return text;
  }

  /**
   * Create fabric.IText object with styles
   */
  static createFabricIText(textGroup: ExtendedTextGroupByStyle): fabric.IText {
    const iText = new fabric.IText(textGroup.textString, {
      left: textGroup.lines[0]?.left || 0,
      top: textGroup.lines[0]?.top || 0,
      fontFamily: textGroup.lineStyle.fontFamily,
      fontSize: textGroup.lineStyle.fontSize,
      fill: textGroup.lineStyle.fill,
      fontWeight: textGroup.lineStyle.fontWeight,
      fontStyle: textGroup.lineStyle.fontStyle as "italic" | "oblique" | "normal" | undefined
    });

    // Apply character-level styles if present
    if (textGroup.lines.length > 0) {
      const styles: any = {};

      for (let lineIndex = 0; lineIndex < textGroup.lines.length; lineIndex++) {
        const line = textGroup.lines[lineIndex];
        if (line.styles && Object.keys(line.styles).length > 0) {
          styles[lineIndex] = line.styles;
        }
      }

      if (Object.keys(styles).length > 0) {
        (iText as any).styles = styles;
      }
    }

    return iText;
  }
}