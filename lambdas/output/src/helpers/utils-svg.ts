import { DOMParser } from '@xmldom/xmldom';
import {
  SVGImageStyles,
  SVGTagHtml,
  SVGTextStyles,
} from '@output/types';

export const insertStringAt = (orginString: string, stringInsert: string, index: number): string =>
  orginString.substr(0, index) + stringInsert + orginString.substr(index);

export const checkHasPrefixXMLX = (elemImg: string) => {
  const regex = new RegExp(`xmlns:xlink="http://www\\.w3\\.org/1999/xlink"`);
  const str = elemImg.replace(/\n/g, '');
  return regex.test(str);
}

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

export const getShapeClipPathTags = (html: string): string[] => {
  return getContentByTag(html, 'clipPath') as string[];
};

export const getBackgroundTag = (html: string): string => {
  const regix = new RegExp(`<g id="([^"]+)_canvas_group_background"[^>]*>(.*?)<\\/g>`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) ?? [];
  return bodyHtml[0] ?? '';
};

export const getImageParentTags = (html: string): string[] => {
  const regix = new RegExp(`<g id="([^"]+)_canvas_group_image_parent_([^"]+)"[^>]*>`, 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) ?? [];
  return bodyHtml ?? [];
};

export const getShapeRectangleTags = (html: string): string[] => {
  const regix = new RegExp("<rect id=\"[^\"]*_canvas_image_[^\"]*\" width=\"(?!0)\\d+(\\.\\d+)?\" height=\"(?!0)\\d+(\\.\\d+)?\"[^>]* data-fill=\"\\{[^}]*\\}\"[^>]*>(.*?)<\\/rect>", 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) ?? [];
  return bodyHtml ?? [];
};

export const getShapeClipPathByRectangleTags = (html: string): string[] => {
  const regix = new RegExp("<rect id=\"[^\"]*_canvas_shape_clipping_[^\"]*\" width=\"(?!0)\\d+(\\.\\d+)?\" height=\"(?!0)\\d+(\\.\\d+)?\"[^>]* data-fill=\"\\{[^}]*\\}\"[^>]*>(.*?)<\\/rect>", 'g');
  let bodyHtml: string | string[] = html.replace(/\n/g, '');
  bodyHtml = bodyHtml.match(regix) ?? [];
  return bodyHtml || [];
};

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
  const newElemImgContent = flag ? elemImg : elemImg.replace(`<${tag}`, `<${tag} xmlns:xlink="http://www.w3.org/1999/xlink"`);
  const parser = new DOMParser();
  const doc = parser.parseFromString(newElemImgContent, 'text/xml');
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

export const getElemAttributesByImageWithRegex = (elemImg: string): SVGImageStyles => {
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
    'transform',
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

export const removeXMLContent = (svgContent: string) => {
  const regex = new RegExp('<\\?xml[^>]*\\?>', 'g'); 
  svgContent = svgContent.replace(regex, ' ');
  return svgContent;
};

export const removeDOCTYPE = (svgContent: string) => {
  const regex = new RegExp('<!DOCTYPE[^>]*>', 'g'); 
  svgContent = svgContent.replace(regex, ' ');
  return svgContent;
}

export const updateXYPosition = (content: string, tag = 'svg', x: number, y: number) => {
  const regexTag = new RegExp(`<${tag}[^>]*>`, 'g');
  const matchTag = [...(content.match(regexTag) ?? [])];
  if (!matchTag?.length) {
    return content;
  }
  const tagContent: any = matchTag[0];
  const replaceRegex = /\b(x|y)="(\d+)"/;
  let newContent = tagContent.replace(replaceRegex, (_: any, attr: string, value: string) => {
    const newValue = attr === 'x' ? (Number(value) + x) : (Number(value) + y);
    return `${attr}="${newValue}"`;
  });

  // Check if x and y attributes are missing and add them if necessary
  if (!/\bx="/.test(newContent)) {
    newContent = newContent.replace(/<(\w+)/, `<$1 x="${x}"`);
  }
  if (!/\by="/.test(newContent)) {
    newContent = newContent.replace(/<(\w+)/, `<$1 y="${y}"`);
  }
  return content.replace(tagContent, newContent);
};

export const updateSize = (content: string, tag = 'svg', size: { width: number, height: number }) => {
  const regexTag = new RegExp(`<${tag}[^>]*>`, 'g');
  const matchTag = [...(content.match(regexTag) ?? [])];
  
  if (!matchTag?.length) {
    return content;
  }
  const tagContent = matchTag[0];
  
  let newContent = tagContent;

  if (/\bwidth="/.test(newContent)) {
    newContent = newContent.replace(/\bwidth="[^"]+"/, `width="${size.width}"`);
  } else {
    newContent = newContent.replace(/<(\w+)/, `<$1 width="${size.width}"`);
  }
  if (/\bheight="/.test(newContent)) {
    newContent = newContent.replace(/\bheight="[^"]+"/, `height="${size.height}"`);
  } else {
    newContent = newContent.replace(/<(\w+)/, `<$1 height="${size.height}"`);
  }

  return content.replace(tagContent, newContent);
}

export const getRowColumnIndex = (columns: number, rows: number, index: number) => {
  if (index === columns * rows) {
    return { row: rows, col: columns };
  }
  const col = index % columns === 0 ? columns : index % columns;
  let row = 1;
  for (let i = 1; i < index; i++) {
    if (i % columns === 0) {
      row += 1;
    }
  }
  return { row, col };
};

export const removeTransform = (content: string) => {
  content = content.replace(/transform="[^"]*"/, '');
  content = content.replace(/transform: matrix\([^)]*\);/, '');
  return content;
}

export const removeViewBox = (content: string) => {
  content = content.replace(/viewBox="[^"]*"/, '');
  return content;
}

export const getMatrixFromTransform = (transform: string) => {
  const regex = /matrix\(([^,]+),([^,]+),([^,]+),([^,]+),([^,]+),([^,]+)\)/;
  const match = transform.match(regex);
  if (match) {
    return match.slice(1).map(Number);
  }
  return [1, 0, 0, 1, 0, 0];
}