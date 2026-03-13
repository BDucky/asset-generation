import {
  PDFDocument,
  PDFPage,
  degrees,
  PDFPageDrawPageOptions,
  rgb,
  PDFName,
  PDFString,
  PDFDict,
  PDFRef,
  PDFArray,
} from 'pdf-lib';
import { Output, MultiplePerPage } from '@shared/API';
import { TrimMarkOptions, TrimMarkLine } from '@output/types';
import { toFixed } from "@shared/helpers/number";
import {
  convertPixelPerInch,
  getPdfZoomValue,
  RATIO_PPI_BETWEEN_LINUX_AND_CHROMIUM,
  TRIM_MARKS_SIZE,
  TRIM_MARKS_SIZE_SPACE_BETWEEN_DESIGNS,
} from "@shared/helpers/units";
import S3 from '@shared/services/s3';

type Size = {
  width: number;
  height: number;
}

type LinkWithBBox = {
  x: number;
  y: number;
  w: number;
  h: number;
  url: string;
};

const LINE_THICKNESS = 4;

/**
 * Handles file assembly and design page tiling for PDFs.
 */
export class PdfFileAssembler {
  private paperSize: Size = { width: 1, height: 1 };

  private pdfSize: Size = { width: 1, height: 1 };

  private output: Output;

  private designPageOutputPaths: string[];

  private spacingBetweenDesigns = 0;

  private printMarginPaper = 0;

  private scaleByRatio = 0;

  private trimMarksLength = 0;

  private trimMarkSpacing = 0;

  private bleedSize = 0;

  private outputPageRows = 1;

  private outputPageColumns = 1;

  constructor(output: Output) {
    this.output = output;
    this.outputPageRows = output.outputPageRows ?? 1;
    this.outputPageColumns = output.outputPageColumns ?? 1;
    this.designPageOutputPaths = output.printPageMap.map(val => `${val.resultFilePath}`);
    const ppi = convertPixelPerInch(output.outputPixelsPerUnit, output.outputPixelDensityUnit);
    const scale = getPdfZoomValue(ppi);
    this.scaleByRatio = scale * RATIO_PPI_BETWEEN_LINUX_AND_CHROMIUM;
  }

  private isDefaultSize(paperSize: Size, pdfSize: Size) {
    const paperWidth = Math.ceil(paperSize.width);
    const paperHeight = Math.ceil(paperSize.height);
    const designWidth = Math.ceil(pdfSize.width);
    const designHeight = Math.ceil(pdfSize.height);

    const isEqualWidth = paperWidth === designWidth;
    const isEqualHeight = paperHeight === designHeight;

    if (isEqualWidth && isEqualHeight) {
      return true;
    }

    // There is a small error when calculating zoom between chromium and linux
    const differenceWidth = toFixed(Math.abs(pdfSize.width - paperSize.width));
    const differenceHeight = toFixed(Math.abs(pdfSize.height - paperSize.height));
    const allowableDifference = 1;
    if (differenceWidth <= allowableDifference && differenceHeight <= allowableDifference) {
      return true;
    }

    return false;
  }

  private getBleedSize() {
    if (!this.output.showBleed) {
      return 0;
    }

    return (Number(this.output.outputPageBleed ?? '37.5') * this.scaleByRatio);
  }

  private getTrimMarksSize() {
    if (!this.output.showTrimMarks) {
      return 0;
    }

    return TRIM_MARKS_SIZE;
  }

  private getTrimMarksSizeSpaceBetweenDesigns() {
    if (!this.output.showTrimMarks) {
      return 0;
    }

    const trimMarksSizeSpaceBetweenDesigns = TRIM_MARKS_SIZE_SPACE_BETWEEN_DESIGNS;
    return trimMarksSizeSpaceBetweenDesigns * this.scaleByRatio;
  }

  private getPrintMarginPaper() {
    if (this.output.fitToEdge) {
      return 0;
    }
    
    const PRINT_MARGIN_PAPER = 56.25; // 0.1875 inches https://corjl-software.atlassian.net/browse/COR-3712
    return (PRINT_MARGIN_PAPER * this.scaleByRatio);
  }

  private getSpaceBetweenDesigns() {
    const SPACE_NO_FIT_TO_EDGE = 12; // 0.04 inches
    const SPACE_FIT_TO_EDGE = 0.3; // 0.001 inches
    if (this.output.fitToEdge) {
      return SPACE_FIT_TO_EDGE * this.scaleByRatio;
    }
    return SPACE_NO_FIT_TO_EDGE * this.scaleByRatio;
  }

  /**
   * Chooses the rotation value (either 0 or 90) that fit more tile instances onto the page
   * @param numTilesRotate0 
   * @param numTilesRotate90 
   * @returns 
   */
  private getBestFitRotation(numTilesRotate0: number, numTilesRotate90: number) {
    const bestFitRotation = numTilesRotate0 >= numTilesRotate90 ? 0 : 90;
    return bestFitRotation;
  }

  private getSizeByRotate(rotation: number) {
    const widthPdfByRotate = rotation == 90 ? this.pdfSize.height : this.pdfSize.width;
    const heightPdfByRotate = rotation == 90 ? this.pdfSize.width : this.pdfSize.height;
    return { widthPdfByRotate, heightPdfByRotate }
  }

  private getMarginPaper(inputMarginPaper: { columns: number, rows: number, widthPdfByRotate: number, heightPdfByRotate: number }) {
    const spacingColumnsByRotate = inputMarginPaper.columns > 1 ? (inputMarginPaper.columns - 1) : 0;
    const spacingRowsByRotate = inputMarginPaper.rows > 1 ? (inputMarginPaper.rows - 1) : 0;
    console.log(`spacingColumnsByRotate: ${spacingColumnsByRotate} | spacingRowsByRotate: ${spacingRowsByRotate}`);
    const spacingColumns = (this.spacingBetweenDesigns * spacingColumnsByRotate);
    const spacingRows = (this.spacingBetweenDesigns * spacingRowsByRotate);
    console.log(`spacingColumns: ${spacingColumns} | spacingRows: ${spacingRows}`);
    const sizeColumns = inputMarginPaper.widthPdfByRotate * inputMarginPaper.columns;
    const sizeRows = inputMarginPaper.heightPdfByRotate * inputMarginPaper.rows;
    console.log(`sizeColumns: ${sizeColumns} | sizeRows: ${sizeRows}`);
    const marginLeftPaper = (this.paperSize.width - sizeColumns - spacingColumns) / 2;
    const marginTopPaper = (this.paperSize.height - sizeRows - spacingRows) / 2;
    console.log(`marginLeftPaper: ${marginLeftPaper} | marginTopPaper: ${marginTopPaper}`);
    return { marginLeftPaper, marginTopPaper };
  }

  private drawTrimMarkLinePdf(pagePdf: PDFPage, trimMarkLine: TrimMarkLine) {
    pagePdf.drawLine({
      start: {
        x: trimMarkLine.x1,
        y: trimMarkLine.y1,
      },
      end: {
        x: trimMarkLine.x2,
        y: trimMarkLine.y2,
      },
      thickness: (LINE_THICKNESS * this.scaleByRatio),
      color: rgb(0.47, 0.47, 0.47),
    });
  }

  private drawBackgroundTransparentWhite(pagePdf: PDFPage) {
    pagePdf.drawRectangle({
      x: 0,
      y: 0,
      width: this.paperSize.width,
      height: this.paperSize.height,
      color: rgb(1, 1, 1),
    })
  }

  private drawTrimMarksPdf(pagePdf: PDFPage, options: TrimMarkOptions) {
    const marginLineTrimMark = (LINE_THICKNESS - 1) * this.scaleByRatio;
    const halfMarginLineTrimMark = (LINE_THICKNESS / 2) * this.scaleByRatio;
    const marginLineTrimMarkSection = (1 * this.scaleByRatio);
    const { x, y, widthPdf, heightPdf, rotation } = options;
    const getTopLeftLines = () => {
      const left = x;
      const top = y + heightPdf;
      const leftVerticalLine = left + this.bleedSize - marginLineTrimMark;
      let topHorizontalLine = top - this.bleedSize - this.trimMarkSpacing + marginLineTrimMark;
      if (rotation === 90) {
        topHorizontalLine = topHorizontalLine + this.trimMarkSpacing;
      }
      // verticalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: leftVerticalLine,
          y1: top - (this.trimMarksLength / 2),
          x2: leftVerticalLine,
          y2: top + this.trimMarksLength,
        },
      );
    
      // horizontalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: left - this.trimMarksLength,
          y1: topHorizontalLine,
          x2: left + (this.trimMarksLength / 2),
          y2: topHorizontalLine,
        },
      );
    }
  
    const getBottomLeftLines = () => {
      const left = x;
      const top = y;
      const leftVerticalLine = left + this.bleedSize - marginLineTrimMark;
      let topHorizontalLine = top + this.bleedSize - marginLineTrimMark;
      if (rotation === 90) {
        topHorizontalLine = topHorizontalLine + this.trimMarkSpacing;
      }

      // verticalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: leftVerticalLine,
          y1: top + (this.trimMarksLength / 2),
          x2: leftVerticalLine,
          y2: top - this.trimMarksLength,
        },
      );
  
      // horizontalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: left - this.trimMarksLength,
          y1: topHorizontalLine,
          x2: left + (this.trimMarksLength / 2),
          y2: topHorizontalLine,
        },
      );
    }
  
    const getTopRightLines = () => {
      const left = x + widthPdf;
      const top = y + heightPdf;
      const leftVerticalLine = left - this.bleedSize + marginLineTrimMark - this.trimMarkSpacing;
      let topHorizontalLine = top - this.bleedSize + marginLineTrimMark - this.trimMarkSpacing;
      if (rotation === 90) {
        topHorizontalLine = topHorizontalLine + this.trimMarkSpacing;
      }
      // verticalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: leftVerticalLine,
          y1: top - (this.trimMarksLength / 2),
          x2: leftVerticalLine,
          y2: top + this.trimMarksLength,
        },
      );
    
      // horizontalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: left - this.trimMarksLength,
          y1: topHorizontalLine,
          x2: left + (this.trimMarksLength / 2),
          y2: topHorizontalLine,
        },
      );
    }
  
    const getBottomRightLines = () => {
      const left = x + widthPdf;
      const top = y;
      const leftVerticalLine = left - this.bleedSize + marginLineTrimMark - this.trimMarkSpacing;
      let topHorizontalLine = top + this.bleedSize - marginLineTrimMark;
      if (rotation === 90) {
        topHorizontalLine = topHorizontalLine + this.trimMarkSpacing;
      }
      // verticalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: leftVerticalLine,
          y1: top + (this.trimMarksLength / 2),
          x2: leftVerticalLine,
          y2: top - this.trimMarksLength,
        },
      );
  
      // horizontalLine
      this.drawTrimMarkLinePdf(pagePdf,
        {
          x1: left - this.trimMarksLength,
          y1: topHorizontalLine,
          x2: left + (this.trimMarksLength / 2),
          y2: topHorizontalLine,
        },
      );
    }

    const getPageColumnsTrimMarks = () => {
      let pageColumns = this.outputPageColumns;
      if (rotation === 90) {
        pageColumns = this.outputPageRows;
      }
  
      if (pageColumns > 1) {
        const getTopBetweenColumnLines = (leftSection: number) => {
          const leftVerticalLine = leftSection - halfMarginLineTrimMark;
          let topVerticalLine = y + heightPdf - this.trimMarkSpacing + marginLineTrimMarkSection;
          if (rotation === 90) {
            topVerticalLine = topVerticalLine + this.trimMarkSpacing;
          }
  
          // verticalLine section
          this.drawTrimMarkLinePdf(pagePdf,
            {
              x1: leftVerticalLine,
              y1: topVerticalLine + this.trimMarksLength,
              x2: leftVerticalLine,
              y2: topVerticalLine,
            },
          );
        };
    
        const getBottomBetweenColumnLines = (leftSection: number) => {
          const leftVerticalLine = leftSection - halfMarginLineTrimMark;
          const top = y;
          let topVerticalLine = top - marginLineTrimMarkSection;
          if (rotation === 90) {
            topVerticalLine = topVerticalLine + this.trimMarkSpacing;
          }
          // verticalLine section
          this.drawTrimMarkLinePdf(pagePdf,
            {
              x1: leftVerticalLine,
              y1: topVerticalLine,
              x2: leftVerticalLine,
              y2: topVerticalLine - this.trimMarksLength,
            },
          );
        };

        const sectionWidth = (widthPdf - this.trimMarkSpacing - (this.bleedSize * 2)) / pageColumns;
        for (let col = 1; col < pageColumns; col++) {
          const leftSection = x + this.bleedSize + (sectionWidth * col);
          getTopBetweenColumnLines(leftSection);
          getBottomBetweenColumnLines(leftSection);
        }
      }
    }
  
    const getPageRowsTrimMarks = () => {
      let pageRows = this.outputPageRows;
      if (rotation === 90) {
        pageRows = this.outputPageColumns;
      }

      if (pageRows > 1) {
        const getLeftBetweenRowLines = (topSection: number) => {
          let topHorizontalLine = topSection - marginLineTrimMarkSection;
          if (rotation === 90) {
            topHorizontalLine = topHorizontalLine + this.trimMarkSpacing;
          }
          // horizontalLine section
          this.drawTrimMarkLinePdf(pagePdf,
            {
              x1: x - (this.trimMarksLength / 2),
              y1: topHorizontalLine,
              x2: x - marginLineTrimMarkSection,
              y2: topHorizontalLine,
            },
          );
        };
    
        const getRightBetweenRowLines = (topSection: number) => {
          const left = x + widthPdf;
          let topHorizontalLine = topSection - marginLineTrimMarkSection;
          if (rotation === 90) {
            topHorizontalLine = topHorizontalLine + this.trimMarkSpacing;
          }
          // horizontalLine section
          this.drawTrimMarkLinePdf(pagePdf,
            {
              x1: left + (this.trimMarksLength / 2) - this.trimMarkSpacing,
              y1: topHorizontalLine,
              x2: left + marginLineTrimMarkSection - this.trimMarkSpacing,
              y2: topHorizontalLine,
            },
          );
  
        };
        
        const sectionHeight = (heightPdf - this.trimMarkSpacing - (this.bleedSize * 2)) / pageRows;
        for (let row = 1; row < pageRows; row++) {
          const topSection = y + this.bleedSize + (sectionHeight * row);
          getLeftBetweenRowLines(topSection);
          getRightBetweenRowLines(topSection);
        }
      }
    }
  
    getTopLeftLines();
    getTopRightLines();
    getBottomLeftLines();
    getBottomRightLines();
    getPageColumnsTrimMarks();
    getPageRowsTrimMarks();
  }

  private async addPageToPdf(pdfDoc: PDFDocument, pagePdf: PDFPage, input: { designPagePath: string; pdfOptions: PDFPageDrawPageOptions }) {
    const pageFileContent = <Uint8Array>await S3.getBufferFile(input.designPagePath);
    if (!pageFileContent) {
      console.warn(`No file content found for path: ${input.designPagePath}`);
      return;
    }

    const [embedPdf] = await Promise.all([
      pdfDoc.embedPdf(pageFileContent).then(([page]) => page),
      this.addLinksToExistingPdf(pdfDoc, pagePdf, pageFileContent, input.pdfOptions),
    ]);
    pagePdf.drawPage(embedPdf, input.pdfOptions);
  }

  private async addLinksToExistingPdf(pdfDoc: PDFDocument, pagePdf: PDFPage, pageContent: Uint8Array, options: PDFPageDrawPageOptions) {
    try {
      const sourcePdf = await PDFDocument.load(pageContent, { ignoreEncryption: true });
      const links = await this.extractLinksFromPdf(sourcePdf);
      if (links.length === 0) {
        return;
      }
      const { width: sourceW, height: sourceH } = sourcePdf.getPages()[0].getSize();
      const { x: offsetX = 0, y: offsetY = 0, rotate = degrees(0) } = options;
      const rotationDegrees = typeof rotate === 'number' ? rotate : rotate.angle;

      const annots = links.map(({ url, x, y, w, h }) => {
        let [transX, transY, transW, transH] = [x, y, w, h];
        if (Math.abs(rotationDegrees + 90) < 1) {
          const [tempX, tempY] = [transX, transY];
          transX = sourceH - tempY - transH;
          transY = sourceW - tempX - transW;
          [transW, transH] = [transH, transW];
          transY += offsetY - sourceW;
        } else if (Math.abs(rotationDegrees - 90) < 1) {
          transX = transY;
          transY = sourceW - x - transW;
          [transW, transH] = [transH, transW];
          transY += offsetY - sourceH;
        } else {
          transY = sourceH - (y + h) + offsetY;
        }

        transX += offsetX;
        return pdfDoc.context.obj({
          Type: PDFName.of('Annot'),
          Subtype: PDFName.of('Link'),
          Rect: [transX, transY, transX + transW, transY + transH],
          Border: [0, 0, 0],
          A: pdfDoc.context.obj({
            Type: PDFName.of('Action'),
            S: PDFName.of('URI'),
            URI: PDFString.of(url),
          }),
        });
      });

      const existingAnnots = pagePdf.node.get(PDFName.of('Annots'));
      if (existingAnnots) {
        const existingArray = <PDFArray>pdfDoc.context.lookup(existingAnnots);
        annots.forEach(annot => existingArray.push(annot));
      } else {
        pagePdf.node.set(PDFName.of('Annots'), pdfDoc.context.obj(annots));
      }
    } catch (error) {
      console.warn(`Error addLinksToExistingPdf: ${JSON.stringify(error)}`);
    }
  }

  private async extractLinksFromPdf(pdfDoc: PDFDocument): Promise<LinkWithBBox[]> {
    const links: LinkWithBBox[] = [];
    try {
      const [page] = pdfDoc.getPages();
      if (!page) {
        return links;
      }

      const annotsRef = page.node.get(PDFName.of('Annots'));
      if (!annotsRef) {
        return links;
      }

      const annotsArray = <PDFArray>pdfDoc.context.lookup(annotsRef);
      if (!annotsArray) {
        return links;
      }

      for (const annotRefObj of annotsArray.asArray()) {
        try {
          const annotDict = <PDFDict>pdfDoc.context.lookup(annotRefObj);
          if (!annotDict) {
            continue;
          }

          const subtype = annotDict.get(PDFName.of('Subtype'));
          if (subtype?.toString() !== '/Link') {
            continue;
          }

          const rectArray = <PDFArray>annotDict.get(PDFName.of('Rect'));
          if (rectArray?.size() !== 4) {
            continue;
          }

          const actionRef = <PDFRef>annotDict.get(PDFName.of('A'));
          if (!actionRef) {
            continue;
          }

          const actionDict = <PDFDict>pdfDoc.context.lookup(actionRef);
          if (!actionDict) {
            continue;
          }

          const uriObj = <PDFString>actionDict.get(PDFName.of('URI'));
          if (!uriObj) {
            continue;
          }

          const url = uriObj.decodeText?.() ?? uriObj.toString().replace(/^\(|\)$/g, '');
          const rectNums = rectArray.asArray().map(obj => parseFloat(obj.toString()));
          const [x1, y1, x2, y2] = rectNums;
          const { height } = page.getSize();

          links.push({
            url,
            x: x1,
            y: height - y2,
            w: x2 - x1,
            h: y2 - y1,
          });
          console.log('extractLinksFromPdf link:', url);
        } catch (err) {
          console.warn(`Failed to parse annotation:`, (err as Error).message);
        }
      }
    } catch (err) {
      console.error(`Failed to extract links from PDF:`, (err as Error).message);
    }
    return links;
  }

  /**
   * Generates a PDF that tiles each pages' content sequentially as many times as will fit
   * If each designPage can be tiled at least once in the PDF output page dimensions, it won't generate more than 1 page for the final output PDF.
   * This is because users currently can't choose how many times to tile each design page - we just calculate the best fit possible.
   * @returns 
   */
  private async generatePdfTileDifferentPage() {
    const { rotation, rows, columns } = this.calculatePaperLayout();
    const { widthPdfByRotate, heightPdfByRotate } = this.getSizeByRotate(rotation);
    const { marginLeftPaper, marginTopPaper } = this.getMarginPaper({ columns, rows, widthPdfByRotate, heightPdfByRotate });
    const pdfDoc = await PDFDocument.create();
    const numberOfPages = rows * columns;
    let currentPageIndex = 0;
    let totalPages = Math.ceil(this.designPageOutputPaths.length / numberOfPages);
    totalPages = totalPages > 1 ? totalPages : 1; // Ensure at least 1 PDF page is generated
    const pageEmbedPromises: Promise<any>[] = [];
    for (let currentPage = 0; currentPage < totalPages; currentPage++) {
      const pagePdf = pdfDoc.addPage([this.paperSize.width, this.paperSize.height]);
      if (!this.output.backgroundTransparent) {
        this.drawBackgroundTransparentWhite(pagePdf);
      }
      for (let row = 1; row <= rows; row += 1) {
        const top = (heightPdfByRotate * row) + (this.spacingBetweenDesigns * (row > 0 ? row - 1 : row));
        for (let column = 0; column < columns; column += 1) {
          const left = (widthPdfByRotate + this.spacingBetweenDesigns) * column;
          this.drawTrimMarksPdf(pagePdf, {
            x: left + marginLeftPaper,
            y: this.paperSize.height - (top + marginTopPaper),
            widthPdf: widthPdfByRotate,
            heightPdf: heightPdfByRotate,
            rotation
          });
        }
      }

      let gridItemsRemaining = numberOfPages;
      for (let row = 1; row <= rows; row += 1) {
        const top = (heightPdfByRotate * (rotation == 90 ? row - 1 : row)) + (this.spacingBetweenDesigns * ( row > 0 ? row - 1 : row));
        for (let column = 0; column < columns; column += 1) {
          const left = (widthPdfByRotate + this.spacingBetweenDesigns) * column;
          let designPagePath = '';
          if (this.designPageOutputPaths[currentPageIndex]) {
            designPagePath = this.designPageOutputPaths[currentPageIndex];
          } else if(gridItemsRemaining >= this.designPageOutputPaths.length) {
            currentPageIndex = 0;
            designPagePath = this.designPageOutputPaths[currentPageIndex];
          }

          if (designPagePath) {
            // Create a promise to 1) fetch the page file buffer from S3, 2) embed the file content as a page in the PDF, then 3) draw the page content as a tile onto the PDF page. 
            pageEmbedPromises.push(this.addPageToPdf(pdfDoc, pagePdf, {
              designPagePath,
              pdfOptions: {
                x: left + marginLeftPaper,
                y: this.paperSize.height - (top + marginTopPaper),
                rotate: degrees(-rotation),
              }
            }));            
          } else {
            console.warn(`>>PdfFileAssember.generatePdfTileDifferentPage(): missing designPagePath for pageIndex ${currentPageIndex}. Page will not be included in PDF download.`)
          }

          currentPageIndex += 1;
          gridItemsRemaining -= 1;
        }
      }
    }

    await Promise.all(pageEmbedPromises);
    return pdfDoc;
  }

  /**
   * Generates a PDF that tiles the SAME page's content as many times as will fit
   * @returns 
   */
  private async generatePdfTileSamePage() {
    const { rotation, rows, columns } = this.calculatePaperLayout();
    const { widthPdfByRotate, heightPdfByRotate } = this.getSizeByRotate(rotation);
    const { marginLeftPaper, marginTopPaper } = this.getMarginPaper({ columns, rows, widthPdfByRotate, heightPdfByRotate });
    const pdfDoc = await PDFDocument.create();
    const pageEmbedPromises: Promise<any>[] = [];
    for (let i = 0; i < this.designPageOutputPaths.length; i++) {
      const designPagePath = this.designPageOutputPaths[i];
      const pagePdf = pdfDoc.addPage([this.paperSize.width, this.paperSize.height]);
      if (!this.output.backgroundTransparent) {
        this.drawBackgroundTransparentWhite(pagePdf);
      }

      if (this.output.showTrimMarks) {
        for (let row = 1; row <= rows; row += 1) {
          const top = (heightPdfByRotate * row) + (this.spacingBetweenDesigns * ( row > 0 ? row - 1 : row));        
          for (let column = 0; column < columns; column += 1) {
            const left = (widthPdfByRotate + this.spacingBetweenDesigns) * column;
            this.drawTrimMarksPdf(pagePdf, {
              x: left + marginLeftPaper,
              y: this.paperSize.height - (top + marginTopPaper),
              widthPdf: widthPdfByRotate,
              heightPdf: heightPdfByRotate,
              rotation,
            });
          }
        }
      }

      for (let row = 1; row <= rows; row += 1) {
        const top = (heightPdfByRotate * (rotation == 90 ? row - 1 : row)) + (this.spacingBetweenDesigns *  ( row > 0 ? row - 1 : row));      
        for (let column = 0; column < columns; column += 1) {
          const left = (widthPdfByRotate + this.spacingBetweenDesigns) * column;
          pageEmbedPromises.push(this.addPageToPdf(pdfDoc, pagePdf, {
            designPagePath,
            pdfOptions: {
              x: left + marginLeftPaper,
              y: this.paperSize.height - (top + marginTopPaper),
              rotate: degrees(-rotation),
            }
          }));  
        }
      }
    }

    await Promise.all(pageEmbedPromises);
    return pdfDoc;
  }

  /**
   * Calculates the page tiling grid for 0° rotation and 90° rotation, and chooses the one with the most tiles fitting within the paperSize dimensions
   * @returns 
   */
  private calculatePaperLayout() {
    let gridRotate0 = this.calculateGridForNormalOrientation(this.paperSize, this.pdfSize);
    let gridRotate90 = this.calculateGridForRotatedOrientation(this.paperSize, this.pdfSize);
    let bestFitRotation = this.getBestFitRotation(gridRotate0.numTiles, gridRotate90.numTiles);
    console.log(`gridRotate0.numTiles: ${gridRotate0.numTiles} | gridRotate90.numTiles: ${gridRotate90.numTiles} | bestFitRotation: ${bestFitRotation}`);
    if ((gridRotate0.numTiles > 1 || gridRotate90.numTiles > 1) && !this.isDefaultSize(this.paperSize, this.pdfSize)) {
      const { width: paperWidth, height: paperHeight } = this.paperSize;
      const { width: containerPageWidth, height: containerPageHeight } = this.pdfSize;
      const printMarginPaper = this.printMarginPaper * 2;
      const columnGapCountRotate0 = gridRotate0.columns > 1 ? (gridRotate0.columns - 1) : 0;

      let spacingBetweenColumnsByRotate0 = this.spacingBetweenDesigns;
      if (columnGapCountRotate0 > 0 && this.output.fitToEdge) {
        spacingBetweenColumnsByRotate0 = paperWidth === (containerPageWidth * gridRotate0.columns) ? 0 : this.spacingBetweenDesigns;
      }

      const rowGapCountRotate0 = gridRotate0.rows > 1 ? (gridRotate0.rows - 1) : 0;
      let spacingBetweenRowsByRotate0 = this.spacingBetweenDesigns;
      if (rowGapCountRotate0 > 0 && this.output.fitToEdge) {
        spacingBetweenRowsByRotate0 = paperHeight === (containerPageHeight * gridRotate0.rows) ? 0 : this.spacingBetweenDesigns;
      }

      const paperWidthRotate0 = paperWidth - (spacingBetweenColumnsByRotate0 * columnGapCountRotate0) - printMarginPaper;
      const paperHeightRotate0 = paperHeight - (spacingBetweenRowsByRotate0 * rowGapCountRotate0) - printMarginPaper;
      const newPaperSizeRotate0: Size = { width: paperWidthRotate0, height: paperHeightRotate0 };
      gridRotate0 = this.calculateGridForNormalOrientation(newPaperSizeRotate0, this.pdfSize);

      let spacingBetweenColumnsByRotate90 = this.spacingBetweenDesigns;
      const columnGapCountRotate90 = gridRotate90.columns > 1 ? (gridRotate90.columns - 1) : 0;
      if (columnGapCountRotate90 > 0 && this.output.fitToEdge) {
        spacingBetweenColumnsByRotate90 = paperHeight === (containerPageWidth * gridRotate90.rows) ? 0 : this.spacingBetweenDesigns;
      }

      let spacingBetweenRowsByRotate90 = this.spacingBetweenDesigns;
      const rowGapCountRotate90 = gridRotate90.rows > 1 ? (gridRotate90.rows - 1) : 0;
      if (rowGapCountRotate90 > 0 && this.output.fitToEdge) {
        spacingBetweenRowsByRotate90 = paperWidth === (containerPageHeight * gridRotate90.columns) ? 0 : this.spacingBetweenDesigns;
      }

      const paperWidthRotate90 = paperWidth - (spacingBetweenColumnsByRotate90 * columnGapCountRotate90) - printMarginPaper;
      const paperHeightRotate90 = paperHeight - (spacingBetweenRowsByRotate90 * rowGapCountRotate90) - printMarginPaper;
      const newPaperSizeRotate90: Size = { width: paperWidthRotate90, height: paperHeightRotate90 };
      gridRotate90 = this.calculateGridForRotatedOrientation(newPaperSizeRotate90, this.pdfSize);
      bestFitRotation = gridRotate0.numTiles >= gridRotate90.numTiles ? 0 : 90;
    }

    console.log(`final gridRotate0.numTiles: ${gridRotate0.numTiles} | gridRotate90.numTiles: ${gridRotate90.numTiles} | bestFitRotation: ${bestFitRotation}`);
    let columns = bestFitRotation === 90 ? gridRotate90.columns : gridRotate0.columns;
    let rows = bestFitRotation === 90 ? gridRotate90.rows : gridRotate0.rows;
    // Set columns/rows to at least 1 each, if there wasn't enough space to tile multiple pages
    if(columns === 0) {
      columns = 1;
    }
  
    if(rows === 0) {
      rows = 1;
    }

    const gridData = {
      rows,
      columns,
      rotation: bestFitRotation,
    };

    return gridData;
  }

  /**
   * Counts the number of times a design page could be tiled on a page without going off the edge.
   * @param sizePaper the length of a single dimension (either width or height) of the PDF to fit tiles into
   * @param sizeGrid the size of the item to tile
   * @param multiplePerPage 
   * @returns 
   */
  private calculateGridCount(sizePaper: number, sizeGrid: number) {
    const sizeGridFloor = Math.floor(sizeGrid);
    const sizePaperCeil = Math.ceil(sizePaper);
    console.log(`sizeGridFloor: ${sizeGridFloor}, sizePaperCeil: ${sizePaperCeil}`);
    if (sizePaperCeil < Math.ceil(sizeGrid)) {
      const maxSize = Math.max(sizePaper, sizeGrid);
      const minSize = Math.min(sizePaper, sizeGrid);
      const diff = maxSize - minSize;
      console.info(`maxSize: ${maxSize}, minSize: ${minSize}, diff: ${diff}, calculateGridCount`);
      return 0;
    }

    if (this.output.multiplePerPage === MultiplePerPage.FALSE) {
      return 1;
    }
  
    let count = 1;
    while (sizeGridFloor * count <= sizePaperCeil - sizeGridFloor) {
      count += 1;
    }
    return count;
  }

  /**
   * The only difference between this method and calculateGridForRotatedOrientation is that this one passes pdfSize.width to calculateGridCount(), while the other uses pdfSize.height
   * @param paperSize 
   * @param pdfSize 
   * @returns 
   */
  private calculateGridForNormalOrientation(paperSize: Size, pdfSize: Size) {
    const columns = this.calculateGridCount(paperSize.width, pdfSize.width);
    const rows = this.calculateGridCount(paperSize.height, pdfSize.height);
    return {
      columns,
      rows,
      numTiles: columns * rows,
    };
  }

  /**
   * 
   * @param paperSize 
   * @param pdfSize 
   * @returns 
   */
  private calculateGridForRotatedOrientation(paperSize: Size, pdfSize: Size) {
    const columns = this.calculateGridCount(paperSize.width, pdfSize.height);
    const rows = this.calculateGridCount(paperSize.height, pdfSize.width);
    return {
      columns,
      rows,
      numTiles: columns * rows,
    };
  }

  /**
   * Entry point for this class
   * Generates a PDF for the given bufferFiles list, either tiling the same design page multiple times, or tiling different design pages as many times as will fit.
   * @returns a buffer of the final output PDF
   */
  async generatePdf(): Promise<Buffer> {
    const outputWidth = Number(this.output.outputWidth) * this.scaleByRatio;
    const outputHeight = Number(this.output.outputHeight) * this.scaleByRatio;
    // If there is only one PDF page and it is the default Size, there will be no need to merge the page and return the pdf page
    const firstPageBuffer = await S3.getBufferFile(this.designPageOutputPaths[0]);
    const pdfDocGetPDF = await PDFDocument.load(firstPageBuffer);
    const pagePDF = pdfDocGetPDF.getPage(0);
    this.pdfSize = { width: pagePDF.getWidth(), height: pagePDF.getHeight() };
    this.paperSize = { width: outputWidth,  height: outputHeight };
    this.bleedSize = this.getBleedSize();
    this.trimMarksLength = this.getTrimMarksSize();

    if (this.isDefaultSize(this.paperSize, this.pdfSize)) {
      this.paperSize = {
        width: this.paperSize.width + (this.trimMarksLength * this.scaleByRatio),
        height: this.paperSize.height + (this.trimMarksLength * this.scaleByRatio),
      }
    } else {
      this.spacingBetweenDesigns = this.getSpaceBetweenDesigns();
      this.printMarginPaper = this.getPrintMarginPaper();
      this.trimMarkSpacing = this.getTrimMarksSizeSpaceBetweenDesigns();
      console.log(`spacingBetweenDesigns: ${this.spacingBetweenDesigns} | scaleByRatio ${this.scaleByRatio} | printMarginPaper: ${this.printMarginPaper} | trimMarkSpacing: ${this.trimMarkSpacing}`);
      this.pdfSize = {
        width: this.pdfSize.width + this.trimMarkSpacing,
        height: this.pdfSize.height + this.trimMarkSpacing,
      };
    }

    console.log(`paperSize: ${JSON.stringify(this.paperSize)} | pdfSize: ${JSON.stringify(this.pdfSize)}`);
    let pdfDoc: any;
    if (this.output.multiplePerPage === MultiplePerPage.ALL) {
      pdfDoc = await this.generatePdfTileDifferentPage();
    } else {
      pdfDoc = await this.generatePdfTileSamePage();
    }

    const pdfBytes = await pdfDoc.save();
    return pdfBytes;
  }
}