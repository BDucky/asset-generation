import * as fs from 'fs';
import { PDFDocument, degrees } from 'pdf-lib';
import { MultiplePerPage } from '@shared/API';
import { FileAssemblerInput } from '@corjl1-output/types';
import { convertResolutionToPPI, getPdfZoomValue } from '@corjl1-output/helpers/units-corjl1';
import { randomString } from '@shared/helpers/string';

type Size = {
  width: number;
  height: number;
};

const SPACE_DESIGNS_DEFAULT = 14;
const SPACE_DESIGNS_EDGE_TO_EDGE = 0.3;
const WORKING_DIR = '/tmp/working';

export class PdfFileAssemblerCorjl1 {
  static async generatePdf(output: FileAssemblerInput, bufferFiles: Buffer[]): Promise<Buffer> {
    console.log(`>PDFFileAssembler.generatePdf(): starting for designId ${output.designId}`);
    const pdfBytes = await this.generatePdfTileSamePage(output, bufferFiles);
    const outputPdf = `${WORKING_DIR}/${randomString()}.pdf`;
    console.log(`>PDFFileAssembler.generatePdf(): writing outputPDF bytes to file: ${outputPdf}`);
    fs.writeFileSync(outputPdf, pdfBytes);
    const fileBuffer = Buffer.from(pdfBytes);
    console.log(`>PDFFileAssembler.generatePdf(): done for designId ${output.designId}`);
    return fileBuffer;
  }

  private static async generatePdfTileSamePage(output: FileAssemblerInput, bufferFiles: Buffer[]) {
    const scale = getPdfZoomValue(convertResolutionToPPI(output.outputPixelsPerUnit, output.outputUnit), 'screenshot');
    console.log('generatePdfTileSamePage Scale: ', scale);
    let paperSize: Size = this.getPaperSize(output.outputWidth, output.outputHeight, scale);
    const pdfSize = await this.getPDFPageDimensions(bufferFiles[0]);
    console.log(`generatePdfTileSamePage: ${output.designId}: pdfSize=${JSON.stringify(pdfSize)}, paperSize=${JSON.stringify(paperSize)}`);
    const { rotation, rows, columns } = this.calculateBestFitGrid(paperSize, pdfSize, output);
    if (rotation === 0 && paperSize.width < pdfSize.width && paperSize.height < pdfSize.height) {
      paperSize = pdfSize;
    }

    const spaceBetweenDesigns = this.isDefaultSize(paperSize, pdfSize) ? 0 : this.getSpaceBetweenDesigns(output.fitToEdge, scale);
    const { widthPdfByRotate, heightPdfByRotate } = this.getSizeByRotate(rotation, pdfSize);
    const { marginLeftPaper, marginTopPaper } = this.getMarginPaper(paperSize, {
      fitToEdge: output.fitToEdge,
      columns,
      rows,
      spaceBetweenDesigns,
      widthPdfByRotate,
      heightPdfByRotate,
    });
    const pdfDoc = await PDFDocument.create();
    for (const bufferFile of bufferFiles) {
      const [embedPdf] = await pdfDoc.embedPdf(bufferFile);
      const page = pdfDoc.addPage([paperSize.width, paperSize.height]);
      for (let row = 1; row <= rows; row += 1) {
        const top = heightPdfByRotate * (rotation == 90 ? row - 1 : row) + spaceBetweenDesigns * (row > 0 ? row - 1 : row);
        const left = widthPdfByRotate + spaceBetweenDesigns;
        const y = paperSize.height - (top + marginTopPaper);
        for (let column = 0; column < columns; column += 1) {
          const options = {
            x: left * column + marginLeftPaper,
            y,
            rotate: degrees(-rotation),
          };
          page.drawPage(embedPdf, options);
        }
      }
    }
    const pdfBytes = await pdfDoc.save();
    console.log(`>>PDFFileAssembler.generatePdfTileSamePage(): done, ${pdfDoc.getPageCount()} pages generated`);
    return pdfBytes;
  }

  private static getPaperSize(outputWidth: number, outputHeight: number, scale: number) {
    const paperSize: Size = {
      width: Number(outputWidth) * scale,
      height: Number(outputHeight) * scale,
    };
    return paperSize;
  }

  private static getSpaceBetweenDesigns(fitToEdge: boolean, scale: number) {
    const spaceBetweenDesigns = fitToEdge ? SPACE_DESIGNS_EDGE_TO_EDGE : SPACE_DESIGNS_DEFAULT;
    console.log(spaceBetweenDesigns, spaceBetweenDesigns * scale, 'spaceBetweenDesigns, spaceBetweenDesigns * scale');
    return spaceBetweenDesigns * scale;
  }

  private static getSizeByRotate(rotation: number, pdfSize: Size) {
    const widthPdfByRotate = rotation == 90 ? pdfSize.height : pdfSize.width;
    const heightPdfByRotate = rotation == 90 ? pdfSize.width : pdfSize.height;
    console.log('widthPdfByRotate, heightPdfByRotate: ', widthPdfByRotate, heightPdfByRotate);
    return { widthPdfByRotate, heightPdfByRotate };
  }

  private static getMarginPaper(
    paperSize: Size,
    input: {
      fitToEdge: boolean;
      columns: number;
      rows: number;
      widthPdfByRotate: number;
      heightPdfByRotate: number;
      spaceBetweenDesigns: number;
    }
  ) {
    const { columns, rows, fitToEdge } = input;
    let marginColumnsByRotate = columns - 1;
    let marginRowsByRotate = rows - 1;
    if (fitToEdge) {
      marginColumnsByRotate = columns > 1 ? columns : 0;
      marginRowsByRotate = rows > 1 ? rows - 1 : 0;
    }

    console.log(marginColumnsByRotate, marginRowsByRotate, 'marginColumnsByRotate, marginRowsByRotate');
    const marginColumns = input.spaceBetweenDesigns * marginColumnsByRotate;
    const marginRows = input.spaceBetweenDesigns * marginRowsByRotate;
    console.log(marginColumns, marginRows, 'marginColumns, marginRows');
    const sizeColumns = input.widthPdfByRotate * columns;
    const sizeRows = input.heightPdfByRotate * rows;
    console.log(sizeColumns, sizeRows, 'sizeColumns, sizeRows');
    const marginLeftPaper = (paperSize.width - sizeColumns - marginColumns) / 2;
    const marginTopPaper = (paperSize.height - sizeRows - marginRows) / 2;
    console.log(marginLeftPaper, marginTopPaper, 'marginLeftPaper, marginTopPaper');
    return { marginLeftPaper, marginTopPaper };
  }

  private static calculateBestFitGrid(paperSize: Size, pdfSize: Size, output: FileAssemblerInput) {
    let gridRotate0 = this.calcGridWithRotate0(paperSize, pdfSize, output.multiplePerPage);
    let gridRotate90 = this.calcGridWithRotate90(paperSize, pdfSize, output.multiplePerPage);
    let bestFitRotation = this.getBestFitRotation(gridRotate0.numTiles, gridRotate90.numTiles);

    if ((gridRotate0.numTiles > 1 || gridRotate90.numTiles > 1) && !this.isDefaultSize(paperSize, pdfSize)) {
      const scale = getPdfZoomValue(convertResolutionToPPI(output.outputPixelsPerUnit, output.outputUnit), 'screenshot');
      const spaceBetweenDesigns = this.getSpaceBetweenDesigns(output.fitToEdge, scale);
      let marginColumnsRotate0 = gridRotate0.columns;
      let marginRowsRotate0 = gridRotate0.rows;
      let marginColumnsRotate90 = gridRotate90.columns;
      let marginRowsRotate90 = gridRotate90.rows;
      if (output.fitToEdge) {
        marginColumnsRotate0 = gridRotate0.columns > 1 ? gridRotate0.columns : 0;
        marginRowsRotate0 = gridRotate0.rows > 1 ? gridRotate0.rows - 1 : 0;
        marginColumnsRotate90 = gridRotate90.columns > 1 ? gridRotate90.columns - 1 : 0;
        marginRowsRotate90 = gridRotate90.rows > 1 ? gridRotate90.rows - 1 : 0;
      }

      const paperWidthRotate0 = paperSize.width - spaceBetweenDesigns * marginColumnsRotate0;
      const paperHeightRotate0 = paperSize.height - spaceBetweenDesigns * marginRowsRotate0;
      const paperWidthRotate90 = paperSize.width - spaceBetweenDesigns * marginColumnsRotate90;
      const paperHeightRotate90 = paperSize.height - spaceBetweenDesigns * marginRowsRotate90;
      const newPaperSizeRotate0: Size = { width: paperWidthRotate0, height: paperHeightRotate0 };
      const newPaperSizeRotate90: Size = { width: paperWidthRotate90, height: paperHeightRotate90 };
      gridRotate0 = this.calcGridWithRotate0(newPaperSizeRotate0, pdfSize, output.multiplePerPage);
      gridRotate90 = this.calcGridWithRotate90(newPaperSizeRotate90, pdfSize, output.multiplePerPage);

      bestFitRotation = gridRotate0.numTiles >= gridRotate90.numTiles ? 0 : 90;
    }

    let columns = bestFitRotation === 90 ? gridRotate90.columns : gridRotate0.columns;
    let rows = bestFitRotation === 90 ? gridRotate90.rows : gridRotate0.rows;

    if (columns === 0) {
      columns = 1;
    }
    if (rows === 0) {
      rows = 1;
    }

    const gridData = {
      rows,
      columns,
      rotation: bestFitRotation,
    };
    return gridData;
  }

  private static isDefaultSize(paperSize: Size, pdfSize: Size) {
    if (paperSize.width === pdfSize.width && paperSize.height === pdfSize.height) {
      return true;
    }
    if (paperSize.width === pdfSize.height && paperSize.height === pdfSize.width) {
      return true;
    }
    return false;
  }

  private static countNumTilesForPage(sizePaper: number, sizeGrid: number, multiplePerPage: MultiplePerPage) {
    if (sizePaper < sizeGrid) {
      return 0;
    }

    if (multiplePerPage === MultiplePerPage.FALSE) {
      return 1;
    }

    let count = 1;
    while (sizeGrid * count <= sizePaper - sizeGrid) {
      count += 1;
    }
    return count;
  }

  private static calcGridWithRotate0(paperSize: Size, pdfSize: Size, multiplePerPage: MultiplePerPage) {
    const columns = this.countNumTilesForPage(paperSize.width, pdfSize.width, multiplePerPage);
    const rows = this.countNumTilesForPage(paperSize.height, pdfSize.height, multiplePerPage);
    return {
      columns,
      rows,
      numTiles: columns * rows,
    };
  }

  private static calcGridWithRotate90(paperSize: Size, pdfSize: Size, multiplePerPage: MultiplePerPage) {
    const columns = this.countNumTilesForPage(paperSize.width, pdfSize.height, multiplePerPage);
    const rows = this.countNumTilesForPage(paperSize.height, pdfSize.width, multiplePerPage);
    return {
      columns,
      rows,
      numTiles: columns * rows,
    };
  }

  private static getBestFitRotation(numTilesRotate0: number, numTilesRotate90: number) {
    const bestFitRotation = numTilesRotate0 >= numTilesRotate90 ? 0 : 90;
    return bestFitRotation;
  }

  private static async getPDFPageDimensions(bufferFile: Buffer): Promise<Size> {
    const pdfDoc = await PDFDocument.load(bufferFile);
    const page = pdfDoc.getPage(0);
    return {
      width: page.getWidth(),
      height: page.getHeight(),
    };
  }
}
