import * as fs from 'fs';
import { JSDOM } from 'jsdom';
import express from 'express';
import { createServer, Server } from 'http';
import { Page, Browser, Viewport, WaitForOptions } from 'puppeteer-core';
import { ChromiumPageInput, GenerateThumbDesignPageInput } from '@corjl1-output/types';
import S3Service from '@shared/services/s3';
import { BrowserPoolCorjl1 } from '@corjl1-output/chromium/browserPoolCorjl1';

if (process.env && process.env.AWS_EXECUTION_ENV) {
  if (!process.env.FONTCONFIG_PATH) {
    process.env.FONTCONFIG_PATH = '/tmp/aws';
  }

  if (!process.env.LD_LIBRARY_PATH) {
    process.env.LD_LIBRARY_PATH = '/tmp/aws/lib';
  } else if (process.env.LD_LIBRARY_PATH.startsWith('/tmp/aws/lib') !== true) {
    process.env.LD_LIBRARY_PATH = [...new Set(['/tmp/aws/lib', ...process.env.LD_LIBRARY_PATH.split(':')])].join(':');
  }
}

export class ChromiumHandlerCorjl1 {
  private readonly MAX_RETRIES = 3;

  private readonly RETRY_DELAY = 1000;

  private readonly MAX_ROUTES = 100;

  private expressServer: Server | null = null;

  private routeCounter = 0;

  private routes: Set<string> = new Set();

  private browserPoolCorjl1: BrowserPoolCorjl1;

  constructor() {
    this.browserPoolCorjl1 = new BrowserPoolCorjl1();
  }

  private async retryOperation<T>(
    operation: () => Promise<T>,
    retries = this.MAX_RETRIES
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (retries > 0) {
        console.log(`Operation failed, retrying... (${retries} attempts left)`);
        await new Promise(resolve => setTimeout(resolve, this.RETRY_DELAY));
        return this.retryOperation(operation, retries - 1);
      }
      throw error;
    }
  }

  private cleanupOldRoutes(app: any): void {
    this.routes.forEach(route => {
      app._router.stack = app._router.stack.filter((layer: any) => 
        layer.route?.path !== route
      );
    });
    this.routes.clear();
  }

  private async getExpressServer(htmlContent: string): Promise<string> {
    if (!this.expressServer) {
      const app = express();
      const port = 0;
      this.expressServer = createServer(app);
      await new Promise<void>((resolve) => {
        this.expressServer?.listen(port, () => resolve());
      });
    }

    const app = (this.expressServer as any)._events.request;
    if (this.routes.size > this.MAX_ROUTES) {
      this.cleanupOldRoutes(app);
    }

    const actualPort = (this.expressServer.address() as any).port;
    const routePath = `/render-${this.routeCounter++}`;
    this.routes.add(routePath);
    app.get(routePath, (req: any, res: any) => {
      res.send(htmlContent);
    });
    return `http://localhost:${actualPort}${routePath}`;
  }

  private async renderContentFrontend(input: ChromiumPageInput | GenerateThumbDesignPageInput): Promise<string> {
    try {
      console.log(`ChromiumHandler >>> renderContentFrontend() START: Page ${input.pageId}`);
      const { Body } = await S3Service.get(input.filePath);
      const { window } = new JSDOM(Body?.toString() as string);
      const pageIds = input.printPageMap.map((pageMap) => pageMap.pageId);
      const paperElements = window.document.getElementsByClassName('paper');
      const paperElementsDeleted = [];

      for (const [index, pageId] of pageIds.entries()) {
        paperElements[index].setAttribute('style', 'margin-top: 0px');
        if (paperElements[index] && pageId !== input.pageId) {
          paperElementsDeleted.push(paperElements[index]);
        }
      }

      for (const paperElementDeleted of paperElementsDeleted) {
        paperElementDeleted.remove();
      }

      console.log(`ChromiumHandler >>> renderContentFrontend() END: Page ${input.pageId}`);
      const contentPage = window.document.documentElement.outerHTML;
      return contentPage;
    } catch (error) {
      console.log(`ChromiumHandler >>> renderContentFrontend() ERROR: Page ${input.pageId}`, error);
      return '';
    }
  }

  private checkImagesRendered() {
    return () => new Promise((resolve, reject) => {
      const checkRenderImage = (path: string) =>  new Promise((resolve) => {
        const fullfill = (image: HTMLImageElement | any) => {
          if (image.naturalWidth) {
            resolve({
              path: image.src,
              naturalWidth: image.naturalWidth,
              width: image.width,
              naturalHeight: image.naturalHeight,
              height: image.height,
              status: 'success',
            });
          } else {
            resolve({
              path: image.src,
              naturalWidth: image.naturalWidth,
              width: image.width,
              status: 'error',
            });
          }
          image.removeEventListener('load', fullfill);
          image.removeEventListener('error', fullfill);
        };

        const image: HTMLImageElement = new Image();
        image.onload = () => fullfill(image);
        image.onerror = () => resolve({ path, status: 'error' });
        image.src = path;
      });

      const getFileType = (src: string) => {
        const lastDot = src.lastIndexOf('.') + 1;
        const format = src.substring(lastDot);
        return format;
      }

      const promises = [];
      const selectors = document.querySelectorAll('svg image');
      for (let i = 0; i < selectors.length; i++) {
        const image = selectors.item(i) as HTMLImageElement;
        if (image.complete) {
          continue;
        }
        const src = image.getAttribute('href') ?? image.getAttribute('src');
        if (!src) {
          continue;
        }

        const format = getFileType(src);
        if (format === 'png') {
          // image.style.transform = 'translate3d(0, 0, 0)';
          // console.log('ImageStyle:', image.style);
        }

        // console.log('HTMLImageElement RUL:', src);
        promises.push(checkRenderImage(src ?? ''));
      }
      Promise.all(promises).then(resolve, reject);
    });
  }

  public async createPageForImageContent(input: ChromiumPageInput, viewport?: Viewport): Promise<Page> {
    return this.retryOperation(async () => {
      console.log(`ChromiumHandler >>> createPageForImageContent() START: Page ${input.pageId}`);
      let browser: Browser | null = null;
      let page: Page | null = null;
      try {
        browser = await this.browserPoolCorjl1.getBrowser();
        const timeout = 14 * 60 * 1000; // 14 minutes
        const options: WaitForOptions = { waitUntil: 'networkidle2', timeout };
        const htmlContent = await this.renderContentFrontend(input);

        // const outputDir = `output/${input.designId}`
        // if (!fs.existsSync(outputDir)) {
        //   fs.mkdirSync(outputDir, { recursive: true });
        // }
        // fs.writeFileSync(`${outputDir}/${input.pageId}.html`, htmlContent);


        const serverUrlCorjl1 = await this.getExpressServer(htmlContent);
        page = await browser.newPage();
        if (viewport) {
          console.log(`ChromiumHandler >>> createPageForImageContent() VIEWPORT: Page: ${input.pageId} ${JSON.stringify(viewport)}`);
          await page.setViewport(viewport);
        }
        console.log(serverUrlCorjl1, 'goto serverUrlCorjl1');
        await page.goto(serverUrlCorjl1, options);
        console.log(serverUrlCorjl1, 'loaded serverUrlCorjl1');
        await page.waitForSelector('.allow-print', { timeout });
        await page.evaluate(this.checkImagesRendered());
        console.log(serverUrlCorjl1, 'canvas-loaded serverUrlCorjl1');
        console.log(`ChromiumHandler >>> createPageForImageContent() END: Page ${input.pageId}`);
        return page;
      } catch (error) {
        console.error(`Error creating page for design ${input.pageId}:`, error);
        this.browserPoolCorjl1.closePage(page);
        this.browserPoolCorjl1.releaseBrowser(browser);
        throw error;
      }
    });
  }

  public async createPageThumbForImageContent(input: GenerateThumbDesignPageInput, viewport: Viewport): Promise<Page> {
    return this.retryOperation(async () => {
      console.log(`ChromiumHandler >>> createPageForImageContent() START: Page ${input.pageId}`);
      let browser: Browser | null = null;
      let page: Page | null = null;
      try {
        browser = await this.browserPoolCorjl1.getBrowser();
        const timeout = 30 * 60 * 1000; // 30 minutes
        const options: WaitForOptions = { waitUntil: 'networkidle2', timeout };
        const htmlContent = await this.renderContentFrontend(input);
        const serverUrl = await this.getExpressServer(htmlContent);
        page = await browser.newPage();
        if (viewport) {
          console.log(`ChromiumHandler >>> createPageThumbForImageContent() VIEWPORT: Page: ${input.pageId} ${JSON.stringify(viewport)}`);
          await page.setViewport(viewport);
        }
        console.log(serverUrl, 'goto serverUrl');
        await page.goto(serverUrl, options);
        console.log(serverUrl, 'loaded serverUrl');
        await page.waitForSelector('.allow-print', { timeout });
        await page.evaluate(this.checkImagesRendered());
        console.log(serverUrl, 'canvas-loaded serverUrl');
        console.log(`ChromiumHandler >>> createPageThumbForImageContent() END: Page ${input.pageId}`);
        return page;
      } catch (error) {
      console.log(`ChromiumHandler >>> createPageThumbForImageContent() ERROR: Page ${input.pageId}`, error);
        this.browserPoolCorjl1.closePage(page);
        this.browserPoolCorjl1.releaseBrowser(browser);
        throw error;
      }
    });
  }

  public async cleanup() {
    console.log('ChromiumHandler.cleanup()');
    await this.browserPoolCorjl1.cleanup();
    if (this.expressServer) {
      this.expressServer.close();
      this.expressServer = null;
    }
  }
}
