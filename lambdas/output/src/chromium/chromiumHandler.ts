import * as fs from 'fs';
import { Page, Browser, Viewport, WaitForOptions } from 'puppeteer-core';
import express from 'express';
import { createServer, Server } from 'http';
import S3 from '@shared/services/s3';
import { InputViewDesignPageChromium } from '@output/types';
import { BrowserPool } from '@output/chromium/browserPool';
import { FontManager } from '@output/chromium/fontManager';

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

process.setMaxListeners(0);
/**
 * Handles launching a Chromium instance and creating a puppeteer Page to render the image data to.
 */
export class ChromiumHandler {

  private readonly MAX_RETRIES = 3;

  private readonly RETRY_DELAY = 1000;

  private readonly MAX_ROUTES = 100;

  private expressServer: Server | null = null;

  private routeCounter = 0;

  private routes: Set<string> = new Set();

  private browserPool: BrowserPool;

  private fontManager: FontManager;

  private expressApp: any = null;

  constructor() {
    this.browserPool = new BrowserPool();
    this.fontManager = new FontManager();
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
      this.expressApp = app;
      const port = 0;

      // Set up font routes for serving bundled fonts
      this.fontManager.setupFontRoutes(app);

      this.expressServer = createServer(app);
      await new Promise<void>((resolve) => {
        this.expressServer?.listen(port, () => resolve());
      });
    }

    const app = this.expressApp || (this.expressServer as any)._events.request;
    if (this.routes.size > this.MAX_ROUTES) {
      this.cleanupOldRoutes(app);
    }

    const actualPort = (this.expressServer.address() as any).port;
    const routePath = `/render-${this.routeCounter++}`;
    this.routes.add(routePath);
    app.get(routePath, (_req: any, res: any) => {
      res.send(htmlContent);
    });
    return `http://localhost:${actualPort}${routePath}`;
  }

  private async waitForSelector(page: Page, className: string, timeout = 60 * 5 * 1000) {
    try {
      await page.waitForSelector(className, { timeout });
    } catch (error) {
      console.error(error);
    }
  }
  /**
   * Creates a new browser Page, renders the HTML image content to it, and scrolls to the right location for a screenshot (?)
   * @param input the Page data to render on the frontend
   * @param viewport Contains width, height, and scale data. Currently only used during the Thumbnail generation process
   * @returns the complete Page object after loading is complete
   */
  public async createPageForImageContent(input: InputViewDesignPageChromium, viewport?: Viewport): Promise<Page> {
    return this.retryOperation(async () => {
      let browser: Browser | null = null;
      let page: Page | null = null;
      const isDebug = ['server', 'dev'].includes(process.env.ENVIRONMENT || 'prod') || input.canUseBetaVersion;
      console.log('createPageForImageContent process.env.ENVIRONMENT: ', process.env.ENVIRONMENT);
      try {
        // Initialize fonts and validate they exist
        await this.fontManager.initializeFonts();

        browser = await this.browserPool.getBrowser();
        let htmlContent = await this.getHtmlContentOutput();
        htmlContent = htmlContent.replace('"##data##"', JSON.stringify(input));
        console.log('createPageForImageContent htmlContent: DONE - fonts served at /cdn/fonts/default/');
        if (!input.isGenerateThumb && isDebug) {
          // tmp: debug
          const filePathHTML = `public/output/${input.prefix}/html/${input.designPage.pageId}.html`;
          await S3.uploadByContent(htmlContent, filePathHTML, 'text/html');
          const publicPathHTMLFromS3 = `${process.env.CORJL_ENV_DOMAIN}/${filePathHTML.replace('public/', '')}`;
          console.log(publicPathHTMLFromS3, 'goto publicPathHTMLFromS3');
        }

        page = await browser.newPage();
        if (viewport) {
          console.log(`createPageForImageContent: using Viewport for designId: ${input.designPage.designId}:`, viewport);
          await page.setViewport({
            width: Math.round(viewport.width),
            height: Math.round(viewport.height),
            deviceScaleFactor: viewport.deviceScaleFactor,
          });
        }

        console.log(`>createPageForImageContent: setting page HTML content for designId ${input.designPage.designId}`);
        // Wait until the page content has finished rendering and there's no more network traffic
        const timeout = 10 * 60 * 1000; // 10 minutes
        const options: WaitForOptions = { waitUntil: 'networkidle2', timeout };
        const serverUrl = await this.getExpressServer(htmlContent);
        await page.goto(serverUrl, options);
        console.log(`createPageForImageContent goto ${input.designPage.designId} DONE ${input.designPage.editorType}`);
        await this.waitForSelector(page, '.canvas-loaded');
        console.log(`createPageForImageContent waitForSelector ${input.designPage.designId} DONE`);
        return page;
      } catch (error) {
        console.error(`Error creating page for design ${input.designPage.designId}:`, error);
        this.browserPool.closePage(page);
        this.browserPool.releaseBrowser(browser);
        throw error;
      }
    });
  }

  private async getHtmlContentOutput(): Promise<string> {
    // LOCAL TEST: Read HTML from local filesystem instead of S3
    const srcFrontendDir = `${__dirname}/../frontend`;
    const contentHtml = fs.readFileSync(`${srcFrontendDir}/index.html`, 'utf8');
    return contentHtml;

    // console.log('getHtmlContentOutput process.env.S3_WEBSITE_CONTENT_BUCKET: ', process.env.S3_WEBSITE_CONTENT_BUCKET);
    // const pathHtml = 'public/static/chromium/index.html';
    // const s3Object = await S3.get(pathHtml, process.env.S3_WEBSITE_CONTENT_BUCKET);
    // if (s3Object.Body) {
    //     console.log('getHtmlContentOutput s3Object.Body success: ', pathHtml);
    //     const contentHtml: string = await S3.bodyToString(s3Object.Body);
    //     return contentHtml;
    // }
    // throw new Error(`getHtmlContentOutput s3Object.Body failed: ${pathHtml}`);
  }

  public async cleanup() {
    await this.browserPool.cleanup();
    if (this.expressServer) {
      this.expressServer.close();
      this.expressServer = null;
    }
  }
}
