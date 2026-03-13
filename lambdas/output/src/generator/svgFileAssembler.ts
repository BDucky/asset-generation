import { Output, MultiplePerPage } from '@shared/API';
import S3 from '@shared/services/s3';
import { TilingGridCalculator, Size } from '@output/generator/tilingGridCalculator';
import { getSvgDimensions, removeXMLContent, removeDOCTYPE } from '@output/helpers/utils-svg';

export class SvgFileAssembler {
  private output: Output;
  private designPageOutputPaths: string[];
  private grid!: TilingGridCalculator;

  constructor(output: Output) {
    this.output = output;
    this.designPageOutputPaths = output.printPageMap.map(val => `${val.resultFilePath}`);
  }

  private extractSvgContent(buffer: Buffer): string {
    let content = buffer.toString('utf-8');
    content = removeXMLContent(content);
    content = removeDOCTYPE(content);
    return content.trim();
  }

  private composeSvgPage(
    tiles: Array<{ svgContent: string; x: number; y: number }>,
    rotation: number,
  ): string {
    const canvasWidth = Math.round(this.grid.paperSize.width);
    const canvasHeight = Math.round(this.grid.paperSize.height);
    const designWidth = Math.round(this.grid.designSize.width);
    const designHeight = Math.round(this.grid.designSize.height);

    let innerSvgs = '';
    for (const tile of tiles) {
      const x = Math.round(tile.x);
      const y = Math.round(tile.y);

      let content = tile.svgContent;

      // Extract existing viewBox or construct one from design dimensions.
      // viewBox is essential for nested SVGs — without it the content won't
      // scale into the width/height viewport and will render clipped or wrong.
      const viewBoxMatch = content.match(/viewBox="([^"]*)"/);
      const viewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 ${designWidth} ${designHeight}`;

      // Replace root <svg> tag: strip all positioning/sizing attrs, then set correct ones
      const svgTagMatch = content.match(/<svg[^>]*>/);
      if (!svgTagMatch) continue;

      const originalTag = svgTagMatch[0];
      let newTag = originalTag;
      newTag = newTag.replace(/\bwidth="[^"]*"/g, '');
      newTag = newTag.replace(/\bheight="[^"]*"/g, '');
      newTag = newTag.replace(/\bviewBox="[^"]*"/g, '');
      newTag = newTag.replace(/\bx="[^"]*"/g, '');
      newTag = newTag.replace(/\by="[^"]*"/g, '');

      if (rotation === 90) {
        // Nested SVG keeps original (unrotated) dimensions; <g> transform handles rotation.
        // rotate(90) = CW, matching the webapp's tiling preview rotation direction.
        newTag = newTag.replace('<svg', `<svg width="${designWidth}" height="${designHeight}" viewBox="${viewBox}"`);
        content = content.replace(originalTag, newTag);
        const tx = x + designHeight;
        innerSvgs += `<g transform="translate(${tx}, ${y}) rotate(90)">\n${content}\n</g>\n`;
      } else {
        newTag = newTag.replace('<svg', `<svg x="${x}" y="${y}" width="${designWidth}" height="${designHeight}" viewBox="${viewBox}"`);
        content = content.replace(originalTag, newTag);
        innerSvgs += `${content}\n`;
      }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth}" height="${canvasHeight}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">
${innerSvgs}</svg>`;
  }

  private buildTilePositions(rows: number, columns: number, widthByRotate: number, heightByRotate: number, marginLeftPaper: number, marginTopPaper: number) {
    const positions: Array<{ x: number; y: number }> = [];
    for (let row = 0; row < rows; row++) {
      const y = marginTopPaper + row * (heightByRotate + this.grid.spacingBetweenDesigns);
      for (let col = 0; col < columns; col++) {
        const x = marginLeftPaper + col * (widthByRotate + this.grid.spacingBetweenDesigns);
        positions.push({ x, y });
      }
    }
    return positions;
  }

  private async generateTileSamePage(): Promise<string[]> {
    const { rotation, rows, columns } = this.grid.calculatePaperLayout();
    const { widthByRotate, heightByRotate } = this.grid.getSizeByRotate(rotation);
    const { marginLeftPaper, marginTopPaper } = this.grid.getMarginPaper({ columns, rows, widthByRotate, heightByRotate });
    const positions = this.buildTilePositions(rows, columns, widthByRotate, heightByRotate, marginLeftPaper, marginTopPaper);
    console.log(`SvgFileAssembler.generateTileSamePage(): rotation=${rotation}, rows=${rows}, columns=${columns}, margins=(${marginLeftPaper}, ${marginTopPaper})`);

    const tileBuffers = await Promise.all(
      this.designPageOutputPaths.map(p => S3.getBufferFile(p))
    );

    const pages: string[] = [];
    for (let i = 0; i < tileBuffers.length; i++) {
      const svgContent = this.extractSvgContent(tileBuffers[i] as Buffer);
      const tiles = positions.map(pos => ({ svgContent, ...pos }));
      pages.push(this.composeSvgPage(tiles, rotation));
    }
    return pages;
  }

  private async generateTileDifferentPage(): Promise<string[]> {
    const { rotation, rows, columns } = this.grid.calculatePaperLayout();
    const { widthByRotate, heightByRotate } = this.grid.getSizeByRotate(rotation);
    const { marginLeftPaper, marginTopPaper } = this.grid.getMarginPaper({ columns, rows, widthByRotate, heightByRotate });
    const numberOfTilesPerPage = rows * columns;
    const totalPages = Math.max(1, Math.ceil(this.designPageOutputPaths.length / numberOfTilesPerPage));
    const positions = this.buildTilePositions(rows, columns, widthByRotate, heightByRotate, marginLeftPaper, marginTopPaper);
    console.log(`SvgFileAssembler.generateTileDifferentPage(): rotation=${rotation}, rows=${rows}, columns=${columns}, tilesPerPage=${numberOfTilesPerPage}, totalPages=${totalPages}`);

    const tileBuffers = await Promise.all(
      this.designPageOutputPaths.map(p => S3.getBufferFile(p))
    );

    const svgContents: string[] = tileBuffers.map(buf => this.extractSvgContent(buf as Buffer));

    const pages: string[] = [];
    let currentTileIndex = 0;
    for (let pageNum = 0; pageNum < totalPages; pageNum++) {
      const tiles: Array<{ svgContent: string; x: number; y: number }> = [];
      let tilesRemaining = numberOfTilesPerPage;

      for (const pos of positions) {
        let svgContent = '';
        if (svgContents[currentTileIndex]) {
          svgContent = svgContents[currentTileIndex];
        } else if (tilesRemaining >= this.designPageOutputPaths.length) {
          currentTileIndex = 0;
          svgContent = svgContents[currentTileIndex];
        }

        if (svgContent) {
          tiles.push({ svgContent, ...pos });
        }
        currentTileIndex++;
        tilesRemaining--;
      }

      pages.push(this.composeSvgPage(tiles, rotation));
    }
    return pages;
  }

  async generateSvgs(): Promise<{ buffers: Buffer[]; format: 'svg' }> {
    console.log(`SvgFileAssembler.generateSvgs(): starting for designId ${this.output.designId}, multiplePerPage=${this.output.multiplePerPage}`);

    const firstBuffer = await S3.getBufferFile(this.designPageOutputPaths[0]);
    const svgString = (firstBuffer as Buffer).toString('utf-8');
    const designSize: Size = getSvgDimensions(svgString);
    const paperSize: Size = {
      width: Number(this.output.outputWidth),
      height: Number(this.output.outputHeight),
    };

    this.grid = new TilingGridCalculator({
      paperSize,
      designSize,
      fitToEdge: this.output.fitToEdge,
      multiplePerPage: this.output.multiplePerPage as MultiplePerPage,
    });

    console.log(`SvgFileAssembler.generateSvgs(): designSize=${JSON.stringify(designSize)}, paperSize=${JSON.stringify(paperSize)}`);

    if (this.grid.isDefaultSize()) {
      console.log('SvgFileAssembler.generateSvgs(): paper matches design size, returning originals');
      const buffers = await Promise.all(
        this.designPageOutputPaths.map(p => S3.getBufferFile(p))
      );
      return { buffers: buffers as Buffer[], format: 'svg' };
    }

    console.log(`SvgFileAssembler.generateSvgs(): spacingBetweenDesigns=${this.grid.spacingBetweenDesigns}, printMarginPaper=${this.grid.printMarginPaper}`);

    let pages: string[];
    if (this.output.multiplePerPage === MultiplePerPage.ALL) {
      pages = await this.generateTileDifferentPage();
    } else {
      pages = await this.generateTileSamePage();
    }

    const buffers = pages.map(svg => Buffer.from(svg, 'utf-8'));
    console.log(`SvgFileAssembler.generateSvgs(): done, generated ${buffers.length} tiled SVG(s)`);
    return { buffers, format: 'svg' };
  }
}
