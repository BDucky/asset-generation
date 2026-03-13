import { DOMParser } from '@xmldom/xmldom';

export const getUnitSvg = (value: string) => {
  const match = /\D{0,2}$/.exec(value);
  return match?.[0] || '';
};

export const isUnitValid = (value: string | undefined, unit: string): boolean => {
  if (!value) {
    // width or height value is undefined
    return false;
  }
  return ['mm', 'cm', 'in', 'pt', 'pc', 'em', 'px', '%', ''].includes(unit);
};

export const parseSvgUnitSvg = (value: string, _fontSize?: number) => {
  const DEFAULT_DPI = 96;
  const DEFAULT_SVG_FONT_SIZE = 16;
    const unit = getUnitSvg(value);
    const number = parseFloat(value);
    const fontSize = _fontSize || DEFAULT_SVG_FONT_SIZE;
    switch (unit) {
      case 'mm':
        return (number * DEFAULT_DPI) / 25.4;
      case 'cm':
        return (number * DEFAULT_DPI) / 2.54;
      case 'in':
        return number * DEFAULT_DPI;
      case 'pt':
        return (number * DEFAULT_DPI) / 72; // or * 4 / 3
      case 'pc':
        return ((number * DEFAULT_DPI) / 72) * 12; // or * 16
      case 'em':
        return number * fontSize;
      default:
        return number;
    }
  };

export const getWidthHeightSvgContent = (svg = '') => {
  const svgTagMatch = svg.match(/<svg[^>]*>/);
  if (!svgTagMatch) {
    return {
      width: undefined,
      height: undefined,
    };
  }
  const widthMatch = svgTagMatch[0]?.match(/\swidth=["'](.*?)["']/);
  const heightMatch = svgTagMatch[0]?.match(/\sheight=["'](.*?)["']/);
  if (!widthMatch && !heightMatch) {
    return {
      width: undefined,
      height: undefined,
    };
  }

  let dims: Record<string, any> = {};

  const widthValue = widthMatch?.[1];
  if (widthValue) {
    const width = parseSvgUnitSvg(widthValue);
    dims = {
      ...dims,
      width,
      widthStr: widthMatch?.[0],
      widthUnit: getUnitSvg(widthValue),
    };
  }
  const heightValue = heightMatch?.[1];
  if (heightValue) {
    const height = parseSvgUnitSvg(heightValue);
    dims = {
      ...dims,
      height,
      heightStr: heightMatch?.[0],
      heightUnit: getUnitSvg(heightValue),
    };
  }
  return dims;
};

export const setViewBoxIfNotExist = (
  svg = '',
  width: number,
  height: number
) => {
  const svgTmp = svg;
  const result = svgTmp.replace(
    '<svg',
    `<svg viewBox="0 0 ${width} ${height}" `
  );
  return result;
};

export const getViewBoxSvg = (svg = '') => {
  const viewboxMatch = svg.match(/viewBox=["'](.*?)["']/i);
  if (viewboxMatch && viewboxMatch[1]) {
    const values = viewboxMatch[1].split(/[ ,]/).filter(Boolean);
    return {
      viewBoxStr: viewboxMatch?.[0],
      widthViewBox: Number(values[2]),
      heightViewBox: Number(values[3]),
    };
  }
  return {
    viewBoxStr: undefined,
    widthViewBox: undefined,
    heightViewBox: undefined,
  };
};

export const setWidthHeightSvg = (svg = '', width: number | undefined, height: number | undefined, unit?: string) => {
  const svgTagMatch = svg.match(/<svg[^>]*>/);
  if (!svgTagMatch) {
    return svg;
  }
  let svgTmp: string = svg;
  const dims = getWidthHeightSvgContent(svg);

  if (width) {
    if (!dims.widthStr) {
      const newUnit: string = unit ?? '';
      svgTmp = svgTmp.replace('<svg', `<svg width="${width}${newUnit}" `);
    } else {
      const newUnit: string = unit ?? dims.widthUnit ?? '';
      svgTmp = svgTmp.replace(dims.widthStr, ` width="${width}${newUnit}"`);
    }
  }

  if (height) {
    if (!dims.heightStr) {
      const newUnit: string = unit ?? '';
      svgTmp = svgTmp.replace('<svg', `<svg height="${height}${newUnit}" `);
    } else {
      const newUnit: string = unit ?? dims.heightUnit ?? '';
      svgTmp = svgTmp.replace(dims.heightStr, ` height="${height}${newUnit}"`);
    }
  }
  return svgTmp;
};

const fixLoadAISvg = (svgContent = ''): string => {
  const isAISvg = svgContent.match(
    /(adobe.com|adobe_illustrator_pgf|Adobe Illustrator)/g
  );
  if (!isAISvg || !isAISvg.length) {
    return svgContent;
  }
  const content = svgContent.match(/<svg[^>]*>([\s\S]*?[\n\s\S]*)<\/svg>/);
  if (!content || !content.length) {
    return svgContent;
  }
  return content[0]
    .replace(/<foreignObject[^>]*>([\s\S]*?)<\/foreignObject>/, '')
    .replace(/<i:pgf[^>]*>([\s\S]*?)<\/i:pgf>/, '')
    .replace(/<i:aipgf[^>]*>([\s\S]*?)<\/i:aipgf>/, '')
    .replace(/xmlns="&ns_sfw;"/, '')
    .replace(/xmlns:i="&ns_ai;"/, '')
    .replace(/xmlns:x="&ns_extend;"/, '')
    .replace(/xmlns:graph="&ns_graphs;"/, '')
    .replace(/i:extraneous="self"/, '');
};

const fixUnescapedChars = (svgContent = ''): string =>
  svgContent.replace(/&lt;|&gt;/g, '');

const removePathsInvalid = (content: string) => {
  // fix error when call fabric.loadSVGFromURL - useHandleElementToCanvas.ts
  // fixed in fabric@6.0.0-beta10
  const pathsRegex = content.match(/<path\b([\s\S]*?)\/>/g);
  if (!pathsRegex?.length) {
    return content;
  }
  let svg = content;
  pathsRegex.forEach((path) => {
    const dRegex = path.match(/\bd=(['"])([\s\S]*?)['"]/);
    const pathData = dRegex?.[2];
    if (!pathData || pathData?.match(/NaN/g)?.length) {
      svg = svg.replace(path, '');
    }
  });
  return svg;
};

const removeUseElementsHrefInvalid = (content: string) => {
  // fix error when call fabric.loadSVGFromURL - useHandleElementToCanvas.ts
  const useElements = content.match(/<use([\s\S]*?)\/>/g);
  if (!useElements?.length) {
    return content;
  }
  let svg = content;
  useElements.forEach((useElement) => {
    const hrefRegex = useElement.match(/href="#(.*?)"/);
    const hrefToId = hrefRegex?.[1];
    if (hrefToId) {
      const existElementHasId = content.match(new RegExp(`id="${hrefToId}"`));
      if (!existElementHasId) {
        svg = svg.replace(useElement, '');
      }
    }
  });
  return svg;
};

const removeXMLContent = (svgContent = ''): string =>  {
  const regex = new RegExp('<\\?xml[^>]*\\?>'); 
  let svg = svgContent;
  svg = svg.replace(regex, '');
  return svg;
}

const removeDoctypeAndCommentsContent = (svgContent = ''): string => {
  let svg: string = svgContent;
  svg = svg.replace(/<!DOCTYPE[^>]*>/, '');
  svg = svg.replace(/<!--[^>]*-->/g, '');
  return svg;
}

const removeDimensionsInvalid = (svgContent = ''): string => {
  const dimensions = getWidthHeightSvgContent(svgContent);
  const width = dimensions?.width;
  const height = dimensions?.height;

  if (width === undefined && height === undefined) {
    return svgContent;
  }
  const widthUnit = dimensions?.widthUnit;
  const heightUnit = dimensions?.heightUnit;

  if (isUnitValid(width, widthUnit) && isUnitValid(height, heightUnit)) {
    return svgContent;
  }
  if (!isUnitValid(width, widthUnit) && !isUnitValid(height, heightUnit)) {
    const newWidth = width || height || 1;
    const newHeight = height || width || 1;
    return setWidthHeightSvg(svgContent, newWidth, newHeight, '');
  }
  if (!isUnitValid(width, widthUnit)) {
    const newWidth = width || height || 1;
    const newUnit = heightUnit || '';
    return setWidthHeightSvg(svgContent, newWidth, undefined, newUnit);
  }
  if (!isUnitValid(height, heightUnit)) {
    const newHeight = height || width || 1;
    const newUnit = widthUnit || '';
    return setWidthHeightSvg(svgContent, undefined, newHeight, newUnit);
  }
  return svgContent;
};

const fixSvgLoadBufferBadDimension = (svgContent = '') => {
  const dimensions = getWidthHeightSvgContent(svgContent);

  let currentContent = svgContent;

  const width = dimensions?.width;
  const isMinimumWidth = width && width < 0.5;

  const height = dimensions?.height;
  const isMinimumHeight = height && height < 0.5;

  if (isMinimumWidth || isMinimumHeight) {
    currentContent = setWidthHeightSvg(
      svgContent,
      isMinimumWidth ? 0.5 : width,
      isMinimumHeight ? 0.5 : height
    );
  }

  const { widthViewBox, heightViewBox, viewBoxStr } = getViewBoxSvg(svgContent);
  if (widthViewBox && heightViewBox && viewBoxStr) {
    const isMinimumWidthViewBox = widthViewBox && widthViewBox < 0.5;
    const isMinimumHeightViewBox = heightViewBox && heightViewBox < 0.5;
    if (isMinimumWidthViewBox || isMinimumHeightViewBox) {
      const newViewBox = `0 0 ${isMinimumWidthViewBox ? 0.5 : widthViewBox} ${
        isMinimumHeightViewBox ? 0.5 : heightViewBox
      }`;
      currentContent = currentContent.replace(
        viewBoxStr,
        `viewBox="${newViewBox}"`
      );
    }
  }
  return currentContent;
};

const removeCustomDataAttrs = (svgContent = ''): string => {
  // #COR-3776
  // data-fill="{&quot;fill&quot;:1,&quot;fillColor&quot;:&quot;#c21815&quot;}"
  // data-stroke="{&quot;stroke&quot;:0,&quot;strokeSize&quot;:10,&quot;strokeColor&quot;:&quot;#000000&quot;}"
  
  // getColors will return colors from data-fill and data-stroke
  // [
  //  '#c21815',
  //  '{&quot;fill&quot;:1,&quot;fillColor&quot;:&quot;#c21815&quot;}',
  //  '{&quot;stroke&quot;:0,&quot;strokeSize&quot;:10,&quot;strokeColor&quot;:&quot;#000000&quot;}',
  // ]
  const regex = /data-(fill|stroke)="(?:\{.*?\}|[^"]*)"/g;
  let svg = svgContent;
  const matches = svg.match(regex);
  if (matches && matches.length) {
    matches.forEach((match) => {
      svg = svg.replace(match, '');
    });
  }
  return svg;
}

const fixSvgContent = (svgContent = ''): string => {
  const fixedAI = fixLoadAISvg(svgContent);
  const fixedUnescaped = fixUnescapedChars(fixedAI);
  const removedPathInvalid = removePathsInvalid(fixedUnescaped);
  const removedUseElementInvalid = removeUseElementsHrefInvalid(removedPathInvalid);
  const removedCustomDataAttrs = removeCustomDataAttrs(removedUseElementInvalid);
  const removedXML = removeXMLContent(removedCustomDataAttrs);
  const removedComments = removeDoctypeAndCommentsContent(removedXML);

  const removedDimsInvalid = removeDimensionsInvalid(removedComments);
  return fixSvgLoadBufferBadDimension(removedDimsInvalid);
};

export const patchSvgContent = (svgContent = ''): string => {
  const svgPatch = fixSvgContent(svgContent);
  return svgPatch;
};

export const svgHasGroups = (content: string) => content.match(/<\/g/g)?.length;

export const setDefaultFillForShape = (content = '', colors: string[]) => {
  colors.forEach((oldColor: string) => {
    content = content.replace(new RegExp(`${oldColor}`, 'gi'), '#000000');
  });
  return content;
};

export const updateSvgDimensions = (content: string): string => {
  const MAX_VALUE = 2000;
  let svg = content;

  const { width, height } = getWidthHeightSvgContent(content);
  const { widthViewBox, heightViewBox } = getViewBoxSvg(content);

  const widthHeightExist = width && height;
  const viewBoxExist = widthViewBox && heightViewBox;

  if (!widthHeightExist) {
    if (!viewBoxExist) {
      svg = setWidthHeightSvg(svg, 1, 1);
      svg = setViewBoxIfNotExist(svg, 1, 1);
    } else {
      const ratioViewBox = heightViewBox / widthViewBox;
      let newWidth = 0;
      let newHeight = 0;

      if (ratioViewBox > 1) {
        newHeight = MAX_VALUE;
        newWidth = (newHeight * widthViewBox) / heightViewBox;
      } else {
        newWidth = MAX_VALUE;
        newHeight = (newWidth * heightViewBox) / widthViewBox;
      }
      svg = setWidthHeightSvg(svg, newWidth, newHeight);
    }
  }
  return svg;
};

// const getHexColor = (color: string, alpha = 1) => {
//   const colorByAlpha = tinycolor(color);
//   colorByAlpha.setAlpha(alpha);
//   return (alpha === 1 ? colorByAlpha.toHexString() : colorByAlpha.toHex8String()).toUpperCase();
// };

// const escapeRegExp = (str: string) => {
//   return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
// };

// export const normalizeColorToHex = (contents = '', colors: string[]) => {
//   let svg: string = contents;
//   const currentHexColors: string[] = [];
//   colors.forEach((color: string) => {
//     const hex = getHexColor(color);
//     // A trick to ignore overwrite color case
//     const tickColor = hex?.replace('#', '--#R--');
//     svg = svg.replace(new RegExp(`["']${escapeRegExp(color)}["']`, 'gi'), `"${tickColor}"`); // fill="#000000" or fill='000000'
    
//     svg = svg.replace(new RegExp(`:\\s?${escapeRegExp(color)};`, 'gi'), `:${tickColor};`); // fill:#000000; or fill: #000000;
//     svg = svg.replace(new RegExp(`:\\s?${escapeRegExp(color)}["']`, 'gi'), `:${tickColor}"`); // fill:#000000" or fill: 000000"
//     currentHexColors.push(hex);
//   });
//   svg = svg.replace(new RegExp('--#R--', 'gi'), '#');
//   return {
//     svg,
//     hexColors: [...new Set(currentHexColors)],
//   };
// };

export function getWidthAndHeightFromPaths(objects: Array<{path: any[]}>) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  objects.forEach(object => {
    if (!object.path) {
      return;
    }

    object.path.forEach(command => {
      const cmdType = command[0] as string;
      const params = command.slice(1);

      // Assuming commands are in the format [cmdType, x, y, ...]
      for (let i = 0; i < params.length; i += 2) {
        const x = params[i];
        const y = params[i + 1];
        if (cmdType.toUpperCase() === 'M' || cmdType.toUpperCase() === 'L' || cmdType.toUpperCase() === 'C') {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    });
  });

  const width = maxX - minX;
  const height = maxY - minY;
  return {
    width,
    height,
  };
}

export function convertGroupToSvg(objects: Array<{path: any[]}>) {
  const xmlns = 'http://www.w3.org/2000/svg';
  const xlink = 'http://www.w3.org/1999/xlink';
  const { width, height } = getWidthAndHeightFromPaths(objects);
  let svgContent = `<svg xmlns="${xmlns}" xmlns:xlink="${xlink}" width="${width}" height="${height}">\n`;
  for (const object of objects) {
    if (!object.path) {
      continue;
    }

    let pathContent = '<path d="';
    object.path.forEach(command => {
      const cmdType = command[0] as string;
      const params = command.slice(1);
      const paramsString = params.join(',');
      pathContent += `${cmdType}${paramsString}`;
    });

    // pathContent = removeZeroPoint(pathContent);
    pathContent += `" fill="#000000" />`;
    svgContent += pathContent;
  }
  svgContent += '</svg>';
  return svgContent;
}

export const getKeyWordsAndPathsFromSvgContent = (contentSvg: string): {
  keywords?: string,
  paths: string[],
} => {
  const parser = new DOMParser();
  const svgDoc = parser.parseFromString(contentSvg, "text/xml");
  const pathElements = svgDoc.getElementsByTagName('path');
  const paths: string[] = [];

  for (const pathElement of pathElements) {
    if (pathElement.parentNode?.nodeName.toLowerCase() !== 'clippath') {
      const path = pathElement.getAttribute('d');
      if (path) {
        paths.push(path);
      }
    }
  }

  if (paths.length === 0) {
    return {
      keywords: undefined,
      paths: [],
    };
  }

  const keywords = `pathCount=${paths.length}path`;
  return {
    keywords,
    paths,
  };
}