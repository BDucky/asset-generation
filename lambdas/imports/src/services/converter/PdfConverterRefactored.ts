import { FabricObject } from '@imports/types';
import { PdfConverterCore, PdfPage } from './pdf/PdfConverterCore';
import { ObjectPdf } from './pdf/types';

/**
 * Refactored PdfConverter that maintains the original interface
 * while using modular components internally
 */
export default class PdfConverterRefactored {
  private core: PdfConverterCore;
  private pageData: PdfPage | null = null;

  constructor(fontFamilyDefault: string) {
    this.core = new PdfConverterCore({
      fontFamilyDefault
    });
  }

  /**
   * Required UDOC interface methods
   */
  StartTGroup(): void {
    // Text group handling - currently empty as in original
  }

  EndTGroup(): void {
    // Text group handling - currently empty as in original
  }

  ShowPage(): void {
    // Page display - currently empty as in original
  }

  StartPage(x: number, y: number, w: number, h: number): void {
    this.core.startPage(x, y, w, h);
  }

  Fill(objectPdf: ObjectPdf): void {
    this.core.fill(objectPdf);
  }

  Stroke(objectPdf: ObjectPdf): void {
    this.core.stroke(objectPdf);
  }

  PutText(objectPdf: ObjectPdf, str: string): void {
    this.core.putText(objectPdf, str);
  }

  PutImage(
    imageObjectPdf: ObjectPdf,
    inputImageBuff: any,
    imageWidth: number,
    imageHeight: number,
    inputImageMaskBuff: any,
    _c: any,
    _t: any
  ): void {
    this.core.putImage(
      imageObjectPdf,
      inputImageBuff,
      imageWidth,
      imageHeight,
      inputImageMaskBuff
    );
  }

  Done(callback: (result: { objects: FabricObject[]; backgroundColor?: string }) => void): void {
    this.core.done().then(pageData => {
      this.pageData = pageData;
      callback({
        objects: pageData.objects,
        backgroundColor: pageData.backgroundColor
      });
    }).catch(error => {
      console.error('Error processing PDF:', error);
      callback({
        objects: [],
        backgroundColor: undefined
      });
    });
  }

  /**
   * Additional helper methods for compatibility
   */
  getPageWidth(): number {
    return this.pageData?.pageWidth || 0;
  }

  getPageHeight(): number {
    return this.pageData?.pageHeight || 0;
  }

  getObjects(): FabricObject[] {
    return this.pageData?.objects || [];
  }

  getBackgroundColor(): string | undefined {
    return this.pageData?.backgroundColor;
  }
}

/**
 * Export the refactored version as default
 * The original PdfConverter can still be imported if needed
 */
export { PdfConverterRefactored };