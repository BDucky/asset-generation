import axios from 'axios';
import { JSDOM } from 'jsdom';
import { Page } from 'puppeteer-core';
import { FileGeneratorInput, SVGImageStyles, SVGSection } from '@corjl1-output/types';
import {
  isText,
  isImage,
  isClipPath,
  hasAdobe,
  hasClipPath,
  getContentByTag,
  getContentByPoint,
  getBackgroundTag,
  getPositionBySections,
  getShapeRectangleTag,
  getElemAttributesByImage,
} from '@corjl1-output/helpers/utils-svg';
import PotraceService from '@corjl1-output/services/potraceService';

export default class SVGService {
  private potraceService = new PotraceService();

  constructor() {
    this.potraceService = new PotraceService();
  }

  private convertSvgBySection = async (svgTag: string, styles: string[]) => {
    const background = getBackgroundTag(svgTag);
    const shapeRectangle = getShapeRectangleTag(svgTag);
    if (background) {
      svgTag = svgTag.replace(background, '##background##');
    }
    if (shapeRectangle) {
      svgTag = svgTag.replace(shapeRectangle, '##shapeRectangle##');
    }
    svgTag = svgTag.replace(/<rect(.*?)<\/rect>/g, '');

    const { window } = new JSDOM(svgTag);
    const elements: Element[] = [...window.document.getElementsByClassName('not-select')];
    const groupElement: Element | null = window.document.getElementsByClassName('group_elements')[0];
    const svgTagTmp: string = svgTag;

    const promiseImageHandle = (innerHTML: string) => {
      return new Promise(async (resolve) => {
        const images = getContentByTag(innerHTML, 'image') as string[];
        const result = [];
        for (const image of images) {
          const imageStyles = getElemAttributesByImage(image);

          const { data } = await axios.get(imageStyles.href);
          if (data.indexOf('svg_has_been_converted') !== -1) {
            const xml = '<?xml version="1.0"?>';
            return data.replace(xml, '');
          }

          let imagePath = getContentByTag(data, 'svg', 0) as string;
          if (!imagePath) {
            return imagePath;
          }

          const classSvg = `svg-${imageStyles.id}`.replace(/_/g, '-');
          const styles: string[] = getContentByTag(imagePath, 'style') as string[];
          for (const style of styles) {
            const allStyle: string[] = style.replace(/<style[^>]*>/g, '').match(/.(.*?){(.*?)}/g) || [];

            let tmpStyle: string = style;
            for (const item of allStyle) {
              tmpStyle = tmpStyle.replace(item, `.${classSvg} ${item}`);
            }
            imagePath = imagePath.replace(style, tmpStyle);
          }

          const imageStylesBySvg: SVGImageStyles = getElemAttributesByImage(imagePath);
          imagePath = imagePath.replace(/<svg[^>]*>/g, '');
          imagePath = `
          <g filter="${imageStyles.filter || ''}">
            <svg xmlns="http://www.w3.org/2000/svg"
              viewBox="${imageStylesBySvg.viewBox}"
              width="${imageStyles.width}"
              height="${imageStyles.height}"
              x="${imageStyles.x}"
              y="${imageStyles.y}"
              fill="${imageStylesBySvg.fill || ''}"
              preserveAspectRatio="${imageStyles.preserveAspectRatio || ''}"
              class="${classSvg} svg_has_been_converted"
              style="${imageStyles.style || ''}"
            >
              ${imagePath}
            </g>
          `;

          result.push({ image, imagePath });
        }
        resolve({ result, type: 'IMAGE' });
      });
    };

    const promiseTextHandle = (innerHTML: string, outerHTML: string) => {
      return new Promise(async (resolve) => {
        const currentOnlyTextHtml: string = svgTagTmp.replace(groupElement?.innerHTML || '', outerHTML);
        const textPath: string = await this.potraceService.convertTextByPotrace(currentOnlyTextHtml, innerHTML, styles);
        resolve({ innerHTML, textPath, type: 'TEXT' });
      });
    };

    const promiseClipPathHandle = (index: number, innerHTML: string, outerHTML: string) => {
      return new Promise(async (resolve) => {
        const outerHtmlByClipPath: string = elements[index + 1].outerHTML || '';
        const clipPathHtml: string = isClipPath(outerHtmlByClipPath) ? outerHtmlByClipPath : '';
        const currentOnlyTextHtml: string = svgTagTmp.replace(groupElement?.innerHTML || '', `${outerHTML}${clipPathHtml}`);
        const textPath: string = await this.potraceService.convertTextClipPathByPotrace(currentOnlyTextHtml, innerHTML, styles);
        resolve({ innerHTML, textPath, clipPathHtml, type: 'TEXT_CLIP_PATH' });
      });
    };

    const promiseShapeHandle = (svgContent: string) => {
      if (!shapeRectangle) {
        return svgContent;
      }
      svgContent = svgContent.replace('##shapeRectangle##', shapeRectangle);
      return svgContent;
    };

    const promiseBackgroundHandle = (svgContent: string) => {
      if (!background) {
        return svgContent;
      }
      svgContent = svgContent.replace('##background##', background);
      return svgContent;
    };

    const promiseAdobeHandle = (svgContent: string) => {
      if (!hasAdobe(svgContent)) {
        return svgContent;
      }

      // Remove content not use
      const pgfs = getContentByPoint(svgContent, '<i:pgf ', '</i:pgf>');
      for (const pgf of pgfs) {
        svgContent = svgContent.replace(pgf, '');
      }
      const pgfRefs = getContentByPoint(svgContent, '<i:pgfRef ', '</i:pgfRef>');
      for (const pgfRef of pgfRefs) {
        svgContent = svgContent.replace(pgfRef, '');
      }

      svgContent = svgContent.replace('<svg', `<svg xmlns:x="&ns_extend;" xmlns:i="&ns_ai;" xmlns:graph="&ns_graphs;"`);
      svgContent = `<!DOCTYPE svg [
        <!ENTITY ns_extend "http://ns.adobe.com/Extensibility/1.0/">
        <!ENTITY ns_ai "http://ns.adobe.com/AdobeIllustrator/10.0/">
        <!ENTITY ns_graphs "http://ns.adobe.com/Graphs/1.0/">
        ]>
        ${svgContent}
      `;
      return svgContent;
    };

    // const elementsResult = (await Promise.all(
    //   elements.map((element: Element, index: number) => {
    //     const { innerHTML, outerHTML } = element;

    //     if (isText(innerHTML) && !hasClipPath(elements, index)) {
    //       console.log(`promiseTextHandle: ${index}`);
    //       return promiseTextHandle(innerHTML, outerHTML);
    //     }
    //     if (isText(innerHTML) && hasClipPath(elements, index)) {
    //       console.log(`promiseClipPathHandle: ${index}`);
    //       return promiseClipPathHandle(index, innerHTML, outerHTML);
    //     }
    //     if (isImage(innerHTML) && !isClipPath(outerHTML)) {
    //       console.log(`promiseImageHandle: ${index}`);
    //       return promiseImageHandle(innerHTML);
    //     }
    //   })
    // )) as SVGSection[];

    const batchSize = 3;
    const elementsResult: SVGSection[] = [];
    console.log(`elements.length: ${elements.length}`);
    for (let i = 0; i < elements.length; i += batchSize) {
      const batch = elements.slice(i, i + batchSize);
      const batchResult = await Promise.all(
        batch.map((element: Element, index: number) => {
        const { innerHTML, outerHTML } = element;
        if (isText(innerHTML) && !hasClipPath(elements, index)) {
          console.log(`promiseTextHandle: ${index}`);
          return promiseTextHandle(innerHTML, outerHTML);
        }
        if (isText(innerHTML) && hasClipPath(elements, index)) {
          console.log(`promiseClipPathHandle: ${index}`);
          return promiseClipPathHandle(index, innerHTML, outerHTML);
        }
        if (isImage(innerHTML) && !isClipPath(outerHTML)) {
          console.log(`promiseImageHandle: ${index}`);
          return promiseImageHandle(innerHTML);
        }
        }).filter(el => Boolean(el))
      );
      elementsResult.push(...batchResult as SVGSection[]);
    }


    for (const element of elementsResult) {
      if (!element) {
        continue;
      }
      if (element.type === 'TEXT') {
        svgTag = svgTag.replace(element.innerHTML, element.textPath);
      }
      if (element.type === 'TEXT_CLIP_PATH') {
        svgTag = svgTag.replace(element.innerHTML, element.textPath).replace(element.clipPathHtml, '');
      }
      if (element.type === 'IMAGE') {
        for (const item of element.result) {
          if (item.imagePath) {
            svgTag = svgTag.replace(item.image, item.imagePath);
          }
          svgTag = svgTag.replace(item.image, '');
        }
      }
    }

    svgTag = svgTag.replace(/&nbsp;/g, ' ');
    svgTag = promiseBackgroundHandle(svgTag);
    svgTag = promiseShapeHandle(svgTag);
    svgTag = promiseAdobeHandle(svgTag);
    return svgTag;
  };

  public async getContentSVG(page: Page, input: FileGeneratorInput) {
    const htmlContent: string = await page.content();
    const headTag = getContentByTag(htmlContent, 'head', 0) as string;
    const styleTag = getContentByTag(headTag, 'style') as string[];
    const positionBySections = getPositionBySections(htmlContent);
    const totalSections = positionBySections.length;
    console.log(`Total Sections: ${totalSections}`);

    const promises = [];
    for (let index = 0; index < totalSections; index++) {
      console.log(`Start Page: ${input.pageId} | Section: ${index + 1}`);
      const svgTag = getContentByTag(htmlContent, 'svg', index) as string;
      const svg = this.convertSvgBySection(svgTag, styleTag);
      promises.push(svg);
      console.log(`End Page: ${input.pageId} | Section: ${index + 1}`);
    }
    const svgContents = await Promise.all(promises);

    if (svgContents.length === 1) {
      return svgContents.join('');
    }

    for (let section = 0; section < svgContents.length; section++) {
      const sectionPosition = positionBySections[section];
      svgContents[section] = svgContents[section].replace('<svg', `<svg x="${sectionPosition.left}" y="${sectionPosition.top}"`);
    }

    return `<svg
      xmlns="http://www.w3.org/2000/svg"
      xmlns:xlink="http://www.w3.org/1999/xlink"
      xmlns:svgjs="http://svgjs.com/svgjs"
      width="${input.pageWidth}"
      height="${input.pageHeight}"
    >
      ${svgContents.join('')}
    </svg>`;
  }

  public async cleanup() {
    await this.potraceService.cleanup();
  }
}
