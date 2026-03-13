import * as fs from 'fs';
import * as path from 'path';
import * as gm from 'gm';
import { Output, MultiplePerPage } from '@shared/API';
import { prepareWorkingDir } from '@shared/helpers/utility';
import { randomString } from '@shared/helpers/string';
import { execShellCommand } from '@shared/helpers/execute';
import S3 from '@shared/services/s3';
import { TilingGridCalculator, Size } from '@output/generator/tilingGridCalculator';
import { convertPixelPerInch } from '@shared/helpers/units';

const IMAGE_WORKING_DIR = '/tmp/working-image-assembler';

export class ImageFileAssembler {
  private output: Output;
  private designPageOutputPaths: string[];
  private grid!: TilingGridCalculator;

  constructor(output: Output) {
    this.output = output;
    this.designPageOutputPaths = output.printPageMap.map(val => `${val.resultFilePath}`);
  }

  /**
   * Determines how many tiled output pages exist when upstream already produced the tiled images.
   * Compares the first page (expected paper-sized/tiled) with the last page (expected native design size).
   * Returns the expected count of tiled pages, or null if upstream tiling is not detected.
   */
  static async detectUpstreamTiledPageCount(output: Output): Promise<number | null> {
    const paths = output.printPageMap.map(val => `${val.resultFilePath}`);
    if (paths.length <= 1) return null;

    const imageMagick = gm.subClass({ imageMagick: true });
    const getDims = (buffer: Buffer): Promise<Size> => new Promise((resolve, reject) => {
      imageMagick(buffer).size((err, size) => {
        if (err) reject(new Error(`Failed to get image dimensions: ${err.message}`));
        else resolve({ width: size.width, height: size.height });
      });
    });

    const firstBuffer = await S3.getBufferFile(paths[0]);
    const firstSize = await getDims(firstBuffer);
    const paperSize: Size = { width: Number(output.outputWidth), height: Number(output.outputHeight) };

    // First page must match paper size for upstream tiling to be the case
    if (Math.abs(firstSize.width - paperSize.width) > 1 || Math.abs(firstSize.height - paperSize.height) > 1) {
      return null;
    }

    const lastBuffer = await S3.getBufferFile(paths[paths.length - 1]);
    const nativeSize = await getDims(lastBuffer);

    // If last page is the same size as first, no mixed sizes — not upstream tiling
    if (nativeSize.width === firstSize.width && nativeSize.height === firstSize.height) {
      return null;
    }

    const tilingGrid = new TilingGridCalculator({
      paperSize,
      designSize: nativeSize,
      fitToEdge: output.fitToEdge,
      multiplePerPage: output.multiplePerPage as MultiplePerPage,
    });
    const { rows, columns } = tilingGrid.calculatePaperLayout();
    const tilesPerPage = rows * columns;
    const expectedTiledPages = Math.ceil(paths.length / tilesPerPage);

    console.log(`ImageFileAssembler.detectUpstreamTiledPageCount(): native=${JSON.stringify(nativeSize)}, tilesPerPage=${tilesPerPage}, expectedTiledPages=${expectedTiledPages}`);
    return expectedTiledPages;
  }

  private async getImageDimensions(buffer: Buffer): Promise<Size> {
    const imageMagick = gm.subClass({ imageMagick: true });
    return new Promise((resolve, reject) => {
      imageMagick(buffer).size((err, size) => {
        if (err) reject(new Error(`Failed to get image dimensions: ${err.message}`));
        else resolve({ width: size.width, height: size.height });
      });
    });
  }

  private async compositeOnCanvas(
    tiles: Array<{ filePath: string; x: number; y: number }>,
    rotation: number,
    outputPath: string,
    format: string,
  ): Promise<void> {
    const canvasWidth = Math.round(this.grid.paperSize.width);
    const canvasHeight = Math.round(this.grid.paperSize.height);
    const isTransparent = this.output.backgroundTransparent && format === 'png';
    const backgroundColor = isTransparent ? 'none' : 'white';

    let cmd = `convert -size ${canvasWidth}x${canvasHeight} xc:${backgroundColor}`;
    for (const tile of tiles) {
      const x = Math.round(tile.x);
      const y = Math.round(tile.y);
      if (rotation === 90) {
        cmd += ` \\( "${tile.filePath}" -rotate 90 \\) -geometry +${x}+${y} -composite`;
      } else {
        cmd += ` "${tile.filePath}" -geometry +${x}+${y} -composite`;
      }
    }
    cmd += ` "${outputPath}"`;

    console.log(`ImageFileAssembler.compositeOnCanvas(): executing ImageMagick command for ${tiles.length} tiles`);
    await execShellCommand(cmd);
  }

  private setImageDPI(imageBuffer: Buffer, ppi: number): Promise<Buffer> {
    const imageMagick = gm.subClass({ imageMagick: true });
    return new Promise((resolve, reject) => {
      imageMagick(imageBuffer)
        .units('PixelsPerInch')
        .density(ppi, ppi)
        .toBuffer((err: Error | null, buffer: Buffer) => {
          if (err) reject(new Error(`Failed to set image DPI: ${err.message}`));
          else resolve(buffer);
        });
    });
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

  private async generateTileSamePage(workingDir: string, format: string): Promise<string[]> {
    const { rotation, rows, columns } = this.grid.calculatePaperLayout();
    const { widthByRotate, heightByRotate } = this.grid.getSizeByRotate(rotation);
    const { marginLeftPaper, marginTopPaper } = this.grid.getMarginPaper({ columns, rows, widthByRotate, heightByRotate });
    const positions = this.buildTilePositions(rows, columns, widthByRotate, heightByRotate, marginLeftPaper, marginTopPaper);
    console.log(`ImageFileAssembler.generateTileSamePage(): rotation=${rotation}, rows=${rows}, columns=${columns}, margins=(${marginLeftPaper}, ${marginTopPaper})`);

    const tileBuffers = await Promise.all(
      this.designPageOutputPaths.map(p => S3.getBufferFile(p))
    );

    const outputPaths: string[] = [];
    for (let i = 0; i < tileBuffers.length; i++) {
      const tilePath = path.join(workingDir, `tile_${i}.${format}`);
      fs.writeFileSync(tilePath, tileBuffers[i]);

      const tiles = positions.map(pos => ({ filePath: tilePath, ...pos }));
      const outputPath = path.join(workingDir, `output_same_${i}.${format}`);
      await this.compositeOnCanvas(tiles, rotation, outputPath, format);
      outputPaths.push(outputPath);
    }
    return outputPaths;
  }

  private async generateTileDifferentPage(workingDir: string, format: string): Promise<string[]> {
    const { rotation, rows, columns } = this.grid.calculatePaperLayout();
    const { widthByRotate, heightByRotate } = this.grid.getSizeByRotate(rotation);
    const { marginLeftPaper, marginTopPaper } = this.grid.getMarginPaper({ columns, rows, widthByRotate, heightByRotate });
    const numberOfTilesPerPage = rows * columns;
    const totalPages = Math.max(1, Math.ceil(this.designPageOutputPaths.length / numberOfTilesPerPage));
    const positions = this.buildTilePositions(rows, columns, widthByRotate, heightByRotate, marginLeftPaper, marginTopPaper);
    console.log(`ImageFileAssembler.generateTileDifferentPage(): rotation=${rotation}, rows=${rows}, columns=${columns}, tilesPerPage=${numberOfTilesPerPage}, totalPages=${totalPages}`);

    const tileBuffers = await Promise.all(
      this.designPageOutputPaths.map(p => S3.getBufferFile(p))
    );
    const tilePaths: string[] = [];
    for (let i = 0; i < tileBuffers.length; i++) {
      const tilePath = path.join(workingDir, `tile_${i}.${format}`);
      fs.writeFileSync(tilePath, tileBuffers[i]);
      tilePaths.push(tilePath);
    }

    const outputPaths: string[] = [];
    let currentTileIndex = 0;
    for (let pageNum = 0; pageNum < totalPages; pageNum++) {
      const tiles: Array<{ filePath: string; x: number; y: number }> = [];
      let tilesRemaining = numberOfTilesPerPage;

      for (const pos of positions) {
        let tilePath = '';
        if (tilePaths[currentTileIndex]) {
          tilePath = tilePaths[currentTileIndex];
        } else if (tilesRemaining >= this.designPageOutputPaths.length) {
          currentTileIndex = 0;
          tilePath = tilePaths[currentTileIndex];
        }

        if (tilePath) {
          tiles.push({ filePath: tilePath, ...pos });
        }
        currentTileIndex++;
        tilesRemaining--;
      }

      const outputPath = path.join(workingDir, `output_diff_${pageNum}.${format}`);
      await this.compositeOnCanvas(tiles, rotation, outputPath, format);
      outputPaths.push(outputPath);
    }
    return outputPaths;
  }

  private cleanupWorkingDir(workingDir: string) {
    try {
      if (fs.existsSync(workingDir)) {
        const files = fs.readdirSync(workingDir);
        for (const file of files) {
          fs.unlinkSync(path.join(workingDir, file));
        }
        fs.rmdirSync(workingDir);
      }
    } catch (error) {
      console.error(`ImageFileAssembler: Error cleaning up working dir ${workingDir}:`, error);
    }
  }

  async generateImages(): Promise<{ buffers: Buffer[]; format: string }> {
    console.log(`ImageFileAssembler.generateImages(): starting for designId ${this.output.designId}, multiplePerPage=${this.output.multiplePerPage}`);

    const pageExtension = this.designPageOutputPaths[0]?.split('.').pop()?.toLowerCase() ?? 'png';
    const format = pageExtension === 'jpeg' ? 'jpeg' : 'png';

    const firstImageBuffer = await S3.getBufferFile(this.designPageOutputPaths[0]);
    const designSize = await this.getImageDimensions(firstImageBuffer);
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

    console.log(`ImageFileAssembler.generateImages(): designSize=${JSON.stringify(designSize)}, paperSize=${JSON.stringify(paperSize)}`);

    if (this.grid.isDefaultSize()) {
      // Paper matches the first image's dimensions. If tiling is requested and there are
      // multiple pages, the upstream renderer may have already produced tiled pages.
      // Check if later pages have a different (native design) size to detect this.
      if (this.output.multiplePerPage !== MultiplePerPage.FALSE && this.designPageOutputPaths.length > 1) {
        const lastBuffer = await S3.getBufferFile(this.designPageOutputPaths[this.designPageOutputPaths.length - 1]);
        const nativeSize = await this.getImageDimensions(lastBuffer);

        if (nativeSize.width !== designSize.width || nativeSize.height !== designSize.height) {
          // Last page is at native design size — upstream already tiled the first N pages.
          // Calculate how many tiled pages exist and return only those.
          const tilingGrid = new TilingGridCalculator({
            paperSize,
            designSize: nativeSize,
            fitToEdge: this.output.fitToEdge,
            multiplePerPage: this.output.multiplePerPage as MultiplePerPage,
          });
          const { rows, columns } = tilingGrid.calculatePaperLayout();
          const tilesPerPage = rows * columns;
          const expectedTiledPages = Math.ceil(this.designPageOutputPaths.length / tilesPerPage);

          console.log(`ImageFileAssembler.generateImages(): upstream tiling detected (native=${JSON.stringify(nativeSize)}). tilesPerPage=${tilesPerPage}, returning first ${expectedTiledPages} of ${this.designPageOutputPaths.length} pages`);

          const tiledPaths = this.designPageOutputPaths.slice(0, expectedTiledPages);
          const buffers = await Promise.all(tiledPaths.map(p => S3.getBufferFile(p)));
          return { buffers, format };
        }
      }

      console.log('ImageFileAssembler.generateImages(): paper matches design size, returning originals');
      const buffers = await Promise.all(
        this.designPageOutputPaths.map(p => S3.getBufferFile(p))
      );
      return { buffers, format };
    }

    console.log(`ImageFileAssembler.generateImages(): spacingBetweenDesigns=${this.grid.spacingBetweenDesigns}, printMarginPaper=${this.grid.printMarginPaper}`);

    const workingDir = `${IMAGE_WORKING_DIR}/${randomString()}`;
    if (!fs.existsSync(IMAGE_WORKING_DIR)) {
      fs.mkdirSync(IMAGE_WORKING_DIR, { recursive: true });
    }
    prepareWorkingDir(workingDir, true);

    try {
      let outputPaths: string[];
      if (this.output.multiplePerPage === MultiplePerPage.ALL) {
        outputPaths = await this.generateTileDifferentPage(workingDir, format);
      } else {
        outputPaths = await this.generateTileSamePage(workingDir, format);
      }

      const ppi = convertPixelPerInch(this.output.outputPixelsPerUnit, this.output.outputPixelDensityUnit);
      const rawBuffers: Buffer[] = outputPaths.map(p => fs.readFileSync(p));
      const buffers = await Promise.all(rawBuffers.map(buf => this.setImageDPI(buf, ppi)));
      console.log(`ImageFileAssembler.generateImages(): done, generated ${buffers.length} tiled image(s) at ${ppi} DPI`);
      return { buffers, format };
    } finally {
      this.cleanupWorkingDir(workingDir);
    }
  }
}
