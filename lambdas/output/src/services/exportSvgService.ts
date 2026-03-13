import { JSDOM } from 'jsdom';
import {
  SVGImageStyles,
  SVGElement,
  SVGImageContent,
  FileGeneratorInput,
  MasterElement,
} from '@output/types';
import {
  getContentByTag,
  getContentByPoint,
  getBackgroundTag,
  getShapeRectangleTags,
  getElemAttributesByImage,
  getRowColumnIndex,
  removeTransform,
  getMatrixFromTransform,
  getImageParentTags,
  getElemAttributesByImageWithRegex,
  getShapeClipPathTags,
  removeDOCTYPE,
  updateXYPosition,
  updateSize,
} from '@output/helpers/utils-svg';
import PotraceService from '@output/services/potraceService';

export class ExportSvgService {
  private potraceService: PotraceService;
  private svgContent: string;
  private backupSvgContent: string;
  private styles: string[];
  private background: string;
  private shapeRectangles: string[];
  private shapeClipPaths: string[];
  private elements: Element[];
  private data: MasterElement[]
  private groupElement: Element | null;
  private configs: FileGeneratorInput;

  constructor(input: FileGeneratorInput, svgContent: string, styles: string[]) {
    this.potraceService = new PotraceService();
    this.styles = styles;
    this.configs = input;
    this.data = input?.elements || [];
    this.background = getBackgroundTag(svgContent);
    this.shapeRectangles = getShapeRectangleTags(svgContent);
    this.shapeClipPaths = getShapeClipPathTags(getContentByTag(svgContent, 'defs')?.[0] || '');
    // Skip text clip path
    this.shapeClipPaths = this.shapeClipPaths.filter(shapeClipPath => shapeClipPath.indexOf('text') === -1);
    if (this.background) {
      svgContent = svgContent.replace(this.background, '##background##');
    }

    if (this.shapeRectangles?.length) {
      this.shapeRectangles.forEach((shapeRectangle, index) => {
        svgContent = svgContent.replace(shapeRectangle, `##shapeRectangles${index}##`);
      });
    }

    if (this.shapeClipPaths?.length) {
      this.shapeClipPaths.forEach((shapeClipPath, index) => {
        svgContent = svgContent.replace(shapeClipPath, `##shapeClipPaths${index}##`);
      });
    }

    svgContent = svgContent.replace(/<rect(.*?)<\/rect>/g, '');
    this.svgContent = svgContent;
    this.backupSvgContent = svgContent;
    const { window } = new JSDOM(this.svgContent);
    this.elements = [...window.document.getElementsByClassName('not-select')];
    this.groupElement = window.document.getElementsByClassName('group_elements')[0];
  }

  private isTextElement(elementHtml: string) {
    return getContentByTag(elementHtml, 'text').length > 0
  }

  private isImageElement(elementHtml: string) {
    return getContentByTag(elementHtml, 'image').length > 0;
  }

  private isClipPath(elementHtml: string) {
    // Need to get id from clip-path
    const clipPathId = elementHtml.match(/clip-path="url\(#([^)]+)\)"/)?.[1];
    if (clipPathId) {
      return clipPathId.includes('canvas_clip_path');
    }
    return false;
  }

  private hasClipPath(index: number) {
    return !!this.isClipPath(this.elements[index + 1]?.outerHTML ?? '');
  }

  private hasAdobe(elementHtml: string) {
    return elementHtml.indexOf('&ns_extend') !== -1 || elementHtml.indexOf('&ns_ai') !== -1 || elementHtml.indexOf('&ns_graphs') !== -1;
  }

  // private hasFilter(elementHtml: string) {
  //   return elementHtml.indexOf('filter') !== -1;
  // }

  // private convertSvgToPng(file: string) {
  //   return new Promise(async (resolve) => {
  //     try {
  //       const pngBuffer = await sharp(Buffer.from(file))
  //         .toFormat('png')
  //         .toBuffer();
  //       const pngDataUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`;
  //       resolve(pngDataUrl);
  //     } catch (error) {
  //       resolve(file);
  //     }
  //   });
  // }

  // private convertImageFilterForUnflattenCase(elementTag: string): Promise<SVGElement> {
  //   return new Promise(async (resolve) => {
  //     const imageElements = getContentByTag(elementTag, 'image');
  //     const svgImages = [];
  //     for (const imageElement of imageElements) {
  //       const imageStyles = getElemAttributesByImage(imageElement);
  //       let imageContent = imageStyles.href;
  //       if (imageContent.startsWith('data:image/svg+xml')) {
  //         if (imageContent.includes('base64')) {
  //           const base64Content = imageContent.split(',')[1];
  //           imageContent = Buffer.from(base64Content, 'base64').toString('utf-8');
  //         } else {
  //           imageContent = decodeURIComponent(imageContent.split(',')[1]);
  //         }

  //         if (imageContent.indexOf('svg_has_been_converted') !== -1) {
  //           const xml = '<?xml version="1.0"?>';
  //           imageContent = imageContent.replace(xml, '');
  //           svgImages.push({ imageElement, imageContent });
  //           return;
  //         }

  //         const classSvg = `svg-${imageStyles.id}`.replace(/_/g, '-');
  //         const styles = getContentByTag(imageContent, 'style');
  //         for (const style of styles) {
  //           const allStyle = style.replace(/<style[^>]*>/g, '').match(/.(.*?){(.*?)}/g) || [];

  //           let tmpStyle = style;
  //           for (const item of allStyle) {
  //             tmpStyle = tmpStyle.replace(item, `.${classSvg} ${item}`);
  //           }
  //           imageContent = imageContent.replace(style, tmpStyle);
  //         }
  
  //         imageContent = imageContent.replace(/<\/svg>/g, '').replace(/<svg[^>]*>/g, '');
  //         const base64ImageContent = await this.convertSvgToPng(imageContent);
  //         imageContent = `
  //           <image
  //             filter="${imageStyles.filter || ''}"
  //             xlink:href="${base64ImageContent}"
  //             width="${imageStyles.width}"
  //             height="${imageStyles.height}"
  //             x="${imageStyles.x}"
  //             y="${imageStyles.y}"
  //             style="${imageStyles.style || ''}"
  //             preserveAspectRatio="${imageStyles.preserveAspectRatio || ''}"
  //           />
  //         `;
  //         svgImages.push({ imageElement, imageContent });
  //       }
  //     }
  //     resolve({
  //       elementTag,
  //       path: '',
  //       type: 'IMAGE',
  //       svgImages,
  //     });
  //   });
  // }

  private convertTextByPosterize(elementTag: string, outerHTML: string, isMultiStyles = false): Promise<SVGElement> {
    return new Promise(async (resolve) => {
      const groupElementContent = this.groupElement?.innerHTML || '';
      const currentOnlyTextHtml: string = this.backupSvgContent.replace(groupElementContent, outerHTML);
      const path = await this.potraceService.convertTextByPotrace(currentOnlyTextHtml, elementTag, this.styles, isMultiStyles);
      resolve({
        type: 'TEXT',
        elementTag,
        path,
      });
    });
  }

  private convertTextClippingMaskByPosterize(index: number, elementTag: string, outerHTML: string): Promise<SVGElement> {
    return new Promise(async (resolve) => {
      const outerHtmlByClipPath: string = this.elements[index + 1].outerHTML || '';
      const clippingMaskTag = this.isClipPath(outerHtmlByClipPath) ? outerHtmlByClipPath : '';

      const imageClipPathTag = getContentByTag(clippingMaskTag, 'image')?.[0] || '';
      const styleImageClipPathTag = getElemAttributesByImage(imageClipPathTag);
      const displayNone = [
        'display: none',
        'visibility: hidden',
        'opacity: 0',
      ];

      if (displayNone.some((style: string) => (styleImageClipPathTag?.style || '').includes(style))) {
        this.elements.splice(index + 1, 1);
        return resolve(this.convertTextByPosterize(elementTag, outerHTML));
      }

      const groupElementContent = this.groupElement?.innerHTML || '';
      const currentOnlyTextHtml: string = this.backupSvgContent.replace(groupElementContent, `${outerHTML}${clippingMaskTag}`);
      const path = await this.potraceService.convertTextClipPathByPotrace(currentOnlyTextHtml, elementTag, this.styles);
      resolve({
        elementTag,
        path,
        clippingMaskTag,
        type: 'TEXT_CLIP_PATH',
      });
    });
  }

  private convertImage(elementTag: string): Promise<SVGElement> {
    return new Promise(async (resolve) => {
      const imageElements = getContentByTag(elementTag, 'image') as string[];
      const svgImages: SVGImageContent[] = [];
      for (const imageElement of imageElements) {
        const imageStyles = getElemAttributesByImage(imageElement);
        let imageContent = imageStyles?.href;
        if (!imageContent) {
          continue;
        }
        if (imageContent.startsWith('data:image/svg+xml')) {
          // TODO: Need to check why have need this condition? It seem likes for special case
          // if (imageContent.includes('base64')) {
          //   const base64Content = imageContent.split(',')[1];
          //   imageContent = Buffer.from(base64Content, 'base64').toString('utf-8');
          // } else {
          // }
          imageContent = decodeURIComponent(imageContent.split(',')[1]);
          if (imageContent.indexOf('svg_has_been_converted') !== -1) {
            console.log('Case svg conveted..');
            const xml = '<?xml version="1.0"?>';
            imageContent = imageContent.replace(xml, '');
            const x = Number(imageStyles?.x) || 0;
            const y = Number(imageStyles?.y) || 0;
            imageContent = updateXYPosition(imageContent, 'svg', x, y)
            const width = Number(imageStyles?.width) || undefined;
            const height = Number(imageStyles?.height) || undefined;
            if (width && height) {
              imageContent = updateSize(imageContent, 'svg', { width, height });
            }
            svgImages.push({ imageElement, imageContent });
            continue;
          }
          const classSvg = `svg-${imageStyles.id}`.replace(/_/g, '-');
          const styles: string[] = getContentByTag(imageContent, 'style') as string[];
          for (const style of styles) {
            const allStyle: string[] = style.replace(/<style[^>]*>/g, '').match(/.(.*?){(.*?)}/g) || [];

            let tmpStyle: string = style;
            for (const item of allStyle) {
              tmpStyle = tmpStyle.replace(item, `.${classSvg} ${item}`);
            }
            imageContent = imageContent.replace(style, tmpStyle);
          }
          const imageStylesBySvg: SVGImageStyles = getElemAttributesByImage(imageContent);
          imageContent = imageContent.replace(/<\/svg>/g, '').replace(/<svg[^>]*>/g, '');
          imageContent = removeDOCTYPE(imageContent);
          imageContent = `
          <g filter="${imageStyles.filter || ''}">
            <svg xmlns="http://www.w3.org/2000/svg"
              xmlns:xlink="http://www.w3.org/1999/xlink"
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
              ${imageContent}
            </svg>
          </g>
          `;
        } else {
          imageContent = imageElement.replace(/xlink:href="([^"]*)"/, `xlink:href="${imageContent}"`);
        }
        svgImages.push({ imageElement, imageContent });
      }
      resolve({
        elementTag,
        path: '',
        type: 'IMAGE',
        svgImages,
      });
    });
  }

  private convertShape(svgContent: string) {
    if (!this.shapeRectangles?.length) {
      return svgContent;
    }
    this.shapeRectangles.forEach((shapeRectangle, index) => {
      svgContent = svgContent.replace(`##shapeRectangles${index}##`, shapeRectangle);
    });

    if (!this.shapeClipPaths?.length) {
      return svgContent;
    }
    this.shapeClipPaths.forEach((shapeClipPath, index) => {
      svgContent = svgContent.replace(`##shapeClipPaths${index}##`, shapeClipPath);
    });
    return svgContent;
  }

  private convertBackground(svgContent: string) {
    if (!this.background) {
      return svgContent;
    }
    this.background = removeTransform(this.background);
    svgContent = svgContent.replace('##background##', this.background);
    return svgContent;
  }

  private convertFillTransparent(svgContent: string) {
    svgContent = svgContent.replace(/fill="transparent"/g, 'fill="none"');
    svgContent = svgContent.replace(/fillColor&quot;:&quot;transparent&quot;/g, "fillColor&quot;:&quot;none&quot;");
    return svgContent;
  }

  private fixAdobeTag(svgContent: string) {
    if (!this.hasAdobe(svgContent)) {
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
  }

  private getBleedSize() {
    const bleedSize = this.configs.showBleed ? (this.configs.pageBleed || 0) : 0;
    return bleedSize;
  }

  private getClipPathId(html: string): string {
    const regex = /clip-path="url\(#([^)]+)\)"/;
    const match = html.match(regex);
    return match ? match[1] : '';
  }
  
  private updateTransformClippingPathWithBleedSize(outerHTML: string, {
    col = 1,
    row = 1,
    bleedSize = 0,
  }: {
    col: number;
    row: number;
    bleedSize: number;
  }) {
    const clipPathId = this.getClipPathId(outerHTML);
    let selectClipPath = this.shapeClipPaths.find(shapeClipPath => shapeClipPath.match(clipPathId));
    const selectClipPathIndex = this.shapeClipPaths.findIndex(shapeClipPath => shapeClipPath.match(clipPathId));
    if (selectClipPath && selectClipPathIndex !== -1) {
      const transform = getMatrixFromTransform(selectClipPath.match(/transform="[^"]*"/)?.[0] as string);
      const translateX = col === 1 ? bleedSize : 0;
      const translateY = row === 1 ? bleedSize : 0;
      transform[4] = transform[4] + translateX;
      transform[5] = transform[5] + translateY;
      selectClipPath = selectClipPath.replace(/transform="[^"]*"/, `transform="matrix(${transform.join(',')})"`);
      this.svgContent = this.svgContent.replace(`##shapeClipPaths${selectClipPathIndex}##`, selectClipPath);
    }
  }

  private getMasterElement(innerHTML: string): MasterElement | undefined {
    const currentData = this.data.find((item: MasterElement) => innerHTML.includes(item.elementKey));
    return currentData;
  }

  private isMultiStyles(masterElement?: MasterElement) {
    if (!masterElement) {
      return false;
    }
    return masterElement.type === 'textbox' && Boolean(Object.keys((masterElement as any)?.styles || {}).length);
  }

  private isHasGradient(masterElement?: MasterElement) {
    if (!masterElement) {
      return false;
    }
    const { backstage = {} } = masterElement;
    if (!Object.keys(backstage).length)  {
      return false;
    }
    const { gradient = {} } = backstage;
    return masterElement.type === 'textbox' && Boolean(gradient?.enabled);
  }


  public async export() {
    const { pageColumns = 1, pageRows = 1, sectionIndex = 1 } = this.configs;
    const { row, col } = getRowColumnIndex(pageColumns, pageRows, sectionIndex);
    const bleedSize = this.getBleedSize();

    const batchSize = 3;
    const elementsResult = [];
    for (let i = 0; i < this.elements.length; i += batchSize) {
      const batch = this.elements.slice(i, i + batchSize);
      const batchResult = await Promise.all(
        batch.map((element: Element, index: number) => {
          const { outerHTML, innerHTML } = element;
          if (this.isTextElement(innerHTML)) {
            const masterElement = this.getMasterElement(innerHTML);
            if (this.hasClipPath(i + index)) {
              return this.convertTextClippingMaskByPosterize(i + index, innerHTML, outerHTML);
            }
            return this.convertTextByPosterize(innerHTML, outerHTML, this.isMultiStyles(masterElement) && !this.isHasGradient(masterElement));
          }

          if (this.isImageElement(innerHTML)) {
            this.updateTransformClippingPathWithBleedSize(outerHTML, { col, row, bleedSize });
            return this.convertImage(innerHTML);
          }
        }).filter(el => Boolean(el))
      );
      elementsResult.push(...batchResult);
    }
  
    for (const element of elementsResult) {
      if (!element) {
        continue;
      }
  
      const { elementTag, clippingMaskTag, path } = element;
     
      switch (element.type) {
        case 'TEXT': {
          this.svgContent = this.svgContent.replace(elementTag, path);
          break;
        }
        case 'TEXT_CLIP_PATH': {
          this.svgContent = this.svgContent.replace(elementTag, path).replace(clippingMaskTag || '', '');
          break;
        }
        case 'IMAGE': {
          for (const item of element.svgImages || []) {
            this.svgContent = this.svgContent.replace(item.imageElement, item.imageContent);
          }
          break;
        }
      }
    }

    const imageParentTags = getImageParentTags(this.svgContent);
    imageParentTags.forEach((imageParentTag: string) => {
      let newImageParentTag = imageParentTag;
      const styles = getElemAttributesByImageWithRegex(imageParentTag);
      const transform = getMatrixFromTransform(styles?.transform || '');
      const translateX = (col === 1) ? bleedSize : 0;
      const translateY = (row === 1) ? bleedSize : 0;
      transform[4] = transform[4] + translateX;
      transform[5] = transform[5] + translateY;
      newImageParentTag = imageParentTag.replace(/transform="[^"]*"/, `transform="matrix(${transform.join(',')})"`);
      this.svgContent = this.svgContent.replace(imageParentTag, newImageParentTag);
    });

    this.svgContent = this.svgContent.replace(/&nbsp;/g, ' ');
    this.svgContent = this.convertBackground(this.svgContent);
    this.svgContent = this.convertShape(this.svgContent);
    this.svgContent = this.convertFillTransparent(this.svgContent);
    this.svgContent = this.fixAdobeTag(this.svgContent);
    return this.svgContent;
  }

  public async cleanup() {
    await this.potraceService.cleanup();
  }
}
