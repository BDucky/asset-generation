import { MultiplePerPage } from '@shared/API';
import { toFixed } from '@shared/helpers/number';

export type Size = {
  width: number;
  height: number;
};

export type GridLayout = {
  rotation: number;
  rows: number;
  columns: number;
};

export type GridMargins = {
  marginLeftPaper: number;
  marginTopPaper: number;
};

const PRINT_MARGIN_PAPER = 56.25; // 0.1875 inches
const SPACE_NO_FIT_TO_EDGE = 12;  // 0.04 inches
const SPACE_FIT_TO_EDGE = 0.3;    // 0.001 inches

export class TilingGridCalculator {
  readonly paperSize: Size;
  readonly designSize: Size;
  readonly spacingBetweenDesigns: number;
  readonly printMarginPaper: number;
  private readonly fitToEdge: boolean;
  private readonly multiplePerPage: MultiplePerPage;

  constructor(config: {
    paperSize: Size;
    designSize: Size;
    fitToEdge: boolean;
    multiplePerPage: MultiplePerPage;
    scaleByRatio?: number;
  }) {
    this.paperSize = config.paperSize;
    this.designSize = config.designSize;
    this.fitToEdge = config.fitToEdge;
    this.multiplePerPage = config.multiplePerPage;
    const scale = config.scaleByRatio ?? 1;
    this.spacingBetweenDesigns = this.fitToEdge
      ? SPACE_FIT_TO_EDGE * scale
      : SPACE_NO_FIT_TO_EDGE * scale;
    this.printMarginPaper = this.fitToEdge ? 0 : PRINT_MARGIN_PAPER * scale;
  }

  isDefaultSize(): boolean {
    const paperWidth = Math.ceil(this.paperSize.width);
    const paperHeight = Math.ceil(this.paperSize.height);
    const designWidth = Math.ceil(this.designSize.width);
    const designHeight = Math.ceil(this.designSize.height);

    if (paperWidth === designWidth && paperHeight === designHeight) {
      return true;
    }

    const differenceWidth = toFixed(Math.abs(this.designSize.width - this.paperSize.width));
    const differenceHeight = toFixed(Math.abs(this.designSize.height - this.paperSize.height));
    const allowableDifference = 1;
    if (differenceWidth <= allowableDifference && differenceHeight <= allowableDifference) {
      return true;
    }

    return false;
  }

  getSizeByRotate(rotation: number): { widthByRotate: number; heightByRotate: number } {
    const widthByRotate = rotation === 90 ? this.designSize.height : this.designSize.width;
    const heightByRotate = rotation === 90 ? this.designSize.width : this.designSize.height;
    return { widthByRotate, heightByRotate };
  }

  getMarginPaper(input: { columns: number; rows: number; widthByRotate: number; heightByRotate: number }): GridMargins {
    const spacingColumnsByRotate = input.columns > 1 ? (input.columns - 1) : 0;
    const spacingRowsByRotate = input.rows > 1 ? (input.rows - 1) : 0;
    const spacingColumns = this.spacingBetweenDesigns * spacingColumnsByRotate;
    const spacingRows = this.spacingBetweenDesigns * spacingRowsByRotate;
    const sizeColumns = input.widthByRotate * input.columns;
    const sizeRows = input.heightByRotate * input.rows;
    const marginLeftPaper = (this.paperSize.width - sizeColumns - spacingColumns) / 2;
    const marginTopPaper = (this.paperSize.height - sizeRows - spacingRows) / 2;
    return { marginLeftPaper, marginTopPaper };
  }

  calculatePaperLayout(): GridLayout {
    let gridRotate0 = this.calculateGridForNormalOrientation(this.paperSize, this.designSize);
    let gridRotate90 = this.calculateGridForRotatedOrientation(this.paperSize, this.designSize);
    let bestFitRotation = gridRotate0.numTiles >= gridRotate90.numTiles ? 0 : 90;

    if ((gridRotate0.numTiles > 1 || gridRotate90.numTiles > 1) && !this.isDefaultSize()) {
      const { width: paperWidth, height: paperHeight } = this.paperSize;
      const { width: designWidth, height: designHeight } = this.designSize;
      const printMarginPaper = this.printMarginPaper * 2;

      const columnGapCountRotate0 = gridRotate0.columns > 1 ? (gridRotate0.columns - 1) : 0;
      let spacingBetweenColumnsByRotate0 = this.spacingBetweenDesigns;
      if (columnGapCountRotate0 > 0 && this.fitToEdge) {
        spacingBetweenColumnsByRotate0 = paperWidth === (designWidth * gridRotate0.columns) ? 0 : this.spacingBetweenDesigns;
      }
      const rowGapCountRotate0 = gridRotate0.rows > 1 ? (gridRotate0.rows - 1) : 0;
      let spacingBetweenRowsByRotate0 = this.spacingBetweenDesigns;
      if (rowGapCountRotate0 > 0 && this.fitToEdge) {
        spacingBetweenRowsByRotate0 = paperHeight === (designHeight * gridRotate0.rows) ? 0 : this.spacingBetweenDesigns;
      }
      const paperWidthRotate0 = paperWidth - (spacingBetweenColumnsByRotate0 * columnGapCountRotate0) - printMarginPaper;
      const paperHeightRotate0 = paperHeight - (spacingBetweenRowsByRotate0 * rowGapCountRotate0) - printMarginPaper;
      gridRotate0 = this.calculateGridForNormalOrientation({ width: paperWidthRotate0, height: paperHeightRotate0 }, this.designSize);

      let spacingBetweenColumnsByRotate90 = this.spacingBetweenDesigns;
      const columnGapCountRotate90 = gridRotate90.columns > 1 ? (gridRotate90.columns - 1) : 0;
      if (columnGapCountRotate90 > 0 && this.fitToEdge) {
        spacingBetweenColumnsByRotate90 = paperHeight === (designWidth * gridRotate90.rows) ? 0 : this.spacingBetweenDesigns;
      }
      let spacingBetweenRowsByRotate90 = this.spacingBetweenDesigns;
      const rowGapCountRotate90 = gridRotate90.rows > 1 ? (gridRotate90.rows - 1) : 0;
      if (rowGapCountRotate90 > 0 && this.fitToEdge) {
        spacingBetweenRowsByRotate90 = paperWidth === (designHeight * gridRotate90.columns) ? 0 : this.spacingBetweenDesigns;
      }
      const paperWidthRotate90 = paperWidth - (spacingBetweenColumnsByRotate90 * columnGapCountRotate90) - printMarginPaper;
      const paperHeightRotate90 = paperHeight - (spacingBetweenRowsByRotate90 * rowGapCountRotate90) - printMarginPaper;
      gridRotate90 = this.calculateGridForRotatedOrientation({ width: paperWidthRotate90, height: paperHeightRotate90 }, this.designSize);
      bestFitRotation = gridRotate0.numTiles >= gridRotate90.numTiles ? 0 : 90;
    }

    let columns = bestFitRotation === 90 ? gridRotate90.columns : gridRotate0.columns;
    let rows = bestFitRotation === 90 ? gridRotate90.rows : gridRotate0.rows;
    columns = Math.max(columns, 1);
    rows = Math.max(rows, 1);

    return { rotation: bestFitRotation, rows, columns };
  }

  private calculateGridCount(sizePaper: number, sizeGrid: number): number {
    const sizeGridFloor = Math.floor(sizeGrid);
    const sizePaperCeil = Math.ceil(sizePaper);
    if (sizePaperCeil < Math.ceil(sizeGrid)) {
      return 0;
    }

    if (this.multiplePerPage === MultiplePerPage.FALSE) {
      return 1;
    }

    let count = 1;
    while (sizeGridFloor * count <= sizePaperCeil - sizeGridFloor) {
      count += 1;
    }
    return count;
  }

  private calculateGridForNormalOrientation(paperSize: Size, designSize: Size) {
    const columns = this.calculateGridCount(paperSize.width, designSize.width);
    const rows = this.calculateGridCount(paperSize.height, designSize.height);
    return { columns, rows, numTiles: columns * rows };
  }

  private calculateGridForRotatedOrientation(paperSize: Size, designSize: Size) {
    const columns = this.calculateGridCount(paperSize.width, designSize.height);
    const rows = this.calculateGridCount(paperSize.height, designSize.width);
    return { columns, rows, numTiles: columns * rows };
  }
}
