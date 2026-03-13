import { Browser, Page, WaitForOptions } from 'puppeteer-core';
import { InputGetSvgDims } from '@image-generation-server/types';
import S3Service from '@shared/services/s3';
import { BrowserPoolCorjl1 } from '@corjl1-output/chromium/browserPoolCorjl1';

const getHtmlContentSvgDims = async (): Promise<string> => {
    const pathHtml = 'public/static/chromium/svg/index.html';
    const s3Object = await S3Service.get(pathHtml, process.env.S3_WEBSITE_CONTENT_BUCKET);
    if (s3Object.Body) {
        const contentHtml: string = s3Object.Body.toString();
        return contentHtml;
    }
    throw new Error(`Failed to get HTML content from S3: ${pathHtml}`);
}

export const getSvgInfo = async (input: InputGetSvgDims) => {
    const browserPool = new BrowserPoolCorjl1();
    const browser: Browser = await browserPool.getBrowser();
    const page: Page = await browser.newPage();
    console.log('start browser and new page');

    try {
        const fileDir = 'public/output/corjl2';
        const {
            orgId,
            name,
            ...svgInfo
        } = input;
        const inputPathHTML = `${fileDir}/html/get-svg-dims/${orgId}/${name}.html`;
        const isFileHtmlS3Exists: boolean = await S3Service.exists(inputPathHTML);
        console.log('isFileHtmlS3Exists', isFileHtmlS3Exists);
        if (!isFileHtmlS3Exists) {
            let contentHtml = await getHtmlContentSvgDims();
            contentHtml = contentHtml.replace('"##data##"', JSON.stringify(svgInfo));
            console.log('done replace contentHtml with data');
            await S3Service.uploadByContent(contentHtml, inputPathHTML, 'text/html');
        }

        const publicPathHTMLFromS3 = `${process.env.CORJL_ENV_DOMAIN}/${inputPathHTML.replace('public/', '')}`;
        console.log('publicPathHTMLFromS3', publicPathHTMLFromS3);
        const options: WaitForOptions = {
            waitUntil: 'networkidle2',
            timeout: 30 * 60 * 1000 // 30 minutes 
        };
        await page.goto(publicPathHTMLFromS3, options);
        console.log('page.goto(publicPathHTMLFromS3', publicPathHTMLFromS3);

        const svgDims = await page.evaluate(() => (window as any).dimensionsFabricSVG);
        console.log('svgDims', JSON.stringify(svgDims));

        await S3Service.delete(inputPathHTML);
        await page.close();

        if (!svgDims) {
            throw new Error('Error getting dimensions');
        }

        return {
            scaleX: svgDims.scaleX,
            scaleY: svgDims.scaleY,
            width: svgDims.widthSvg,
            height: svgDims.heightSvg,
        };
    } catch (error) {
        console.error('Error getting SVG dimensions: ', error);
        await page.close();
        throw error;
    } finally {
        await browserPool.cleanup();
    }
}
