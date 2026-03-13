import { JSDOM } from 'jsdom';
import {
  SVGImageStyles,
  SVGPositionSections,
  SVGTagHtml,
  SVGTextStyles,
} from '@corjl1-output/types';

export const isText = (html: string) => getContentByTag(html, 'text').length > 0;
export const isImage = (html: string) => getContentByTag(html, 'image').length > 0;
export const isClipPath = (html: string) => html.indexOf('clip-path') !== -1;
export const hasAdobe = (html: string) => html.indexOf('&ns_extend') !== -1 || html.indexOf('&ns_ai') !== -1 || html.indexOf('&ns_graphs') !== -1;
export const hasClipPath = (elements: Element[], index: number) => !!isClipPath(elements[index + 1]?.outerHTML ?? '');

export const insertStringAt = (orginString: string, stringInsert: string, index: number): string =>
  orginString.substr(0, index) + stringInsert + orginString.substr(index);

export const getContentByTag = (html: string, tag: SVGTagHtml, index: number | string = 'all'): string | string[] => {
  const regix = new RegExp(`<${tag}(.*?)<\\/${tag}>`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) || [];
  if (typeof index === 'number') {
    return bodyHtml[index];
  }
  return bodyHtml;
};

export const getContentByPoint = (html: string, startHtml: string, endHtml: string): string[] => {
  const regix = new RegExp(`${startHtml}(.*?)${endHtml}`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) || [];
  return bodyHtml;
};

export const getBackgroundTag = (html: string): string => {
  const regix = new RegExp(`<g id="drawing_(.?)_0_group_background(.*?)<\\/g>`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) ?? [];
  return bodyHtml[0] ?? '';
};

export const getShapeRectangleTag = (html: string): string => {
  const regix = new RegExp(`<rect id="drawing_(.?)_0_canvas_image_(.*?)<\\/rect>`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) ?? [];
  return bodyHtml[0] ?? '';
};

export const getElemAttributesByImage = (elemImg: string): SVGImageStyles => {
  const attributes: any = {};
  const regex = /[\s\r\t\n]*([a-z0-9\-_]+)[\s\r\t\n]*=[\s\r\t\n]*(['"])((?:\\\2|(?!\2).)*)\2/gi;
  const keyAttributes: string[] = [
    'id',
    'fill',
    'href',
    'viewBox',
    'width',
    'height',
    'x',
    'y',
    'filter',
    'preserveAspectRatio',
    'fontFamily',
    'style',
  ];
  let match = null;

  while ((match = regex.exec(elemImg))) {
    let attribute: any = match[1];
    const value: string = match[3];
    const index: number = attribute.indexOf('-');

    if (index !== -1) {
      attribute = attribute.replace('-', '');
      attribute = attribute.split('');
      attribute[index] = attribute[index].toUpperCase();
      attribute = attribute.join('');
    }

    if (keyAttributes.includes(attribute)) {
      attributes[attribute] = value;
    }
  }
  return attributes;
};

export const getElemAttributesByText = (elemText: string): SVGTextStyles => {
  const attributes: any = {};
  const regex = /[\s\r\t\n]*([a-z0-9\-_]+)[\s\r\t\n]*=[\s\r\t\n]*(['"])((?:\\\2|(?!\2).)*)\2/gi;
  const stylesByString: string[] = [
    'id',
    'fontFamily',
    'fontWeight',
    'fill',
    'fontStyle',
    'style',
    'textAnchor',
    'transform',
    'stroke',
    'filter',
    'href',
    'preserveAspectRatio',
    'viewBox',
  ];
  const stylesByNumber: string[] = ['x', 'y', 'width', 'height', 'fontSize', 'letterSpacing', 'size', 'strokeWidth', 'strokeOpacity', 'dy'];

  let match = null;
  while ((match = regex.exec(elemText))) {
    let attribute: any = match[1];
    const value: string = match[3];
    const index: number = attribute.indexOf('-');
    if (index !== -1) {
      attribute = attribute.replace(/-/g, '');
      attribute = attribute.split('');
      attribute[index] = attribute[index].toUpperCase();
      attribute = attribute.join('');
    }
    if (stylesByString.includes(attribute)) {
      attributes[attribute] = value;
    }
    if (stylesByNumber.includes(attribute)) {
      attributes[attribute] = Number(value.replace('px', ''));
    }
  }
  return attributes;
};

export const replacePathToGroup = (innerHTML: string, path: string) => {
  const pathByGroup = [...(innerHTML.match(/<g[^>]*>/g) ?? [])][0].replace(/transform[^>]*\)" /g, '');
  return `${pathByGroup} ${path} </g>`;
};

export const getPositionBySections = (body: string): SVGPositionSections[] => {
  const { window } = new JSDOM(body);
  const elementArtboards: Element = window.document.getElementsByClassName('paper')[0];
  const elementArtboard: Element = window.document.getElementsByClassName('artboard')[0];
  const styleArtboards = (window.getComputedStyle(elementArtboards) as any)['_values'] ?? {};
  const styleArtboard = (window.getComputedStyle(elementArtboard) as any)['_values'] ?? {};

  console.log('styleArtboards:', styleArtboards);
  console.log('styleArtboard:', styleArtboard);
  const pageWidth = Number(styleArtboards.width?.replace('px', '') ?? 0);
  const pageHeight = Number(styleArtboards.height?.replace('px', '') ?? 0);
  const sectionWidth = Number(styleArtboard.width?.replace('px', '') ?? 0);
  const sectionHeight = Number(styleArtboard.height?.replace('px', '') ?? 0);

  const pageColumns = pageWidth / sectionWidth;
  const pageRows = pageHeight / sectionHeight;
  const sections = pageColumns * pageRows || 1;
  const sectionData = [];

  let top = 0;
  let left = 0;
  for (let sectionIndex = 1; sectionIndex <= sections; sectionIndex++) {
    sectionData.push({ top, left });
    left += sectionWidth;
    if (left >= pageWidth) {
      top += sectionHeight;
      left = 0;
    }
  }
  return sectionData;
};

export const getSvgDimensions = (content: string): { width: number; height: number } => {
  const regexSvg = /<svg[^>]*>/g;
  const matchSvg = [...(content.match(regexSvg) ?? [])];
  const svg: any = matchSvg[0];
  const regexWidth = /width="([^"]*)"/g;
  const regexHeight = /height="([^"]*)"/g;
  const width = svg.match(regexWidth)[0].match(/\d+/)[0];
  const height = svg.match(regexHeight)[0].match(/\d+/)[0];
  return { width: Number(width), height: Number(height) };
};
