import { DOMParser } from '@xmldom/xmldom';
import { 
  SVGImageStyles,
  SVGTagHtml,
} from "@image-generation-server/types";

export const getContentByTag = (html: string, tag: SVGTagHtml, index: number | string = 'all'): string | string[] => {
  const regix = new RegExp(`<${tag}(.*?)<\\/${tag}>`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) || [];
  if (typeof index === 'number') {
    return bodyHtml[index];
  }
  return bodyHtml;
};

export const checkHasPrefixXMLX = (elemImg: string) => {
  const regex = new RegExp(`xmlns:xlink="http://www\\.w3\\.org/1999/xlink"`);
  const str = elemImg.replace(/\n/g, '');
  return regex.test(str);
}

export const getElemAttributesByImage = (elemImg: string, tag = 'image'): SVGImageStyles => {
  const flag = checkHasPrefixXMLX(elemImg);
  const isImageTag = /<image[^>]*>/i.test(elemImg);
  const isSvgTag = /<svg[^>]*>/i.test(elemImg);
  if (isImageTag) {
    tag = 'image';
  }
  if (isSvgTag) {
    tag = 'svg';
  }
  const newImageElement = flag ? elemImg : elemImg.replace(`<${tag}`, `<${tag} xmlns:xlink="http://www.w3.org/1999/xlink"`);
  const parser = new DOMParser();
  const doc = parser.parseFromString(newImageElement, 'text/xml');
  const imageElement = doc.getElementsByTagName(tag)[0];
  
  const keyAttributes = [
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
    'transform',
  ];

  const attributes: { [key: string]: any } = {};
  if (imageElement) {
    for (let i = 0; i < imageElement.attributes.length; i++) {
      const attr = imageElement.attributes[i];
      const name = attr.name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
      if (keyAttributes.includes(name)) {
        attributes[name] = attr.value;
      }
      /// For xlink:href case
      if (attr.name === 'xlink:href') {
        attributes['href'] = attr.value;
      }
    }
  }
  return attributes as SVGImageStyles;
}

export const getSVGSectionTags = (content: string, index: string | number = 'all') => {
  const regix = new RegExp('<svg[^>]*class="[^"]*svg-main-canvas[^"]*"[^>]*>', 'g');
  const matches: string[] = [];
  let match;

  while ((match = regix.exec(content)) !== null) {
    const startIndex = match.index;
    const openTag = match[0];
    let depth = 1;
    let endIndex = startIndex + openTag.length;

    // Find the corresponding closing </svg> tag
    while (depth > 0 && endIndex < content.length) {
      const nextOpen = content.indexOf('<svg', endIndex);
      const nextClose = content.indexOf('</svg>', endIndex);

      if (nextClose === -1) break;

      if (nextOpen !== -1 && nextOpen < nextClose) {
        depth++;
        endIndex = nextOpen + 4; // Move past the <svg
      } else {
        depth--;
        endIndex = nextClose + 6; // Move past the </svg>
      }
    }

    if (depth === 0) {
      matches.push(content.substring(startIndex, endIndex));
    }
  }
  if (typeof index === 'number') {
    return matches[index] ?? '';
  }
  return matches;
}