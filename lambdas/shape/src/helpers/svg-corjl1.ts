import { parse } from "svg-parser";
import { ListColorsFromSVG } from "@shape/types";
import { performTaskWithTimeLimit } from "@shared/helpers/utility"

const types: ["fill", "stroke"] = ["fill", "stroke"];

const shouldAddDefaultField = (contents: string) => {
  const regexr = /<svg[^>]*>/gi;
  const matches = contents.match(regexr);
  if (!matches?.[0]) {
    return false;
  }
  return matches[0].indexOf("fill=") === -1;
};

const lineBreakStringBy = (str: string, symbol: string) => {
  return str.replace(new RegExp(symbol, 'g'), `${symbol}\n`);
};

const getStyleDefine = (contents: string) => {
  const regexr = /<style(.*)<\/style>/;
  const result = contents.match(regexr);

  if (result?.[0]) {
    // line break for class
    result[0] = lineBreakStringBy(result[0], '}');
    return result[0];
  }
  return undefined;
};

const getColorsMapClass = (contents: string, type: "fill" | "stroke") => {
  const styleDefine = getStyleDefine(contents);

  if (!styleDefine) {
    return new Map();
  }

  const result = new Map();
  const stringMatchObject = [
    ...styleDefine.matchAll(new RegExp("\\.(.*?){.*?" + type + ":(?!url)(.+?);", "gi")),
  ];

  stringMatchObject.forEach((obj) => {
    if (obj[1].indexOf(',.') >= 0) {
      // CASE .st1,.st2,.st3{fill:none}
      obj[1].split(',.').forEach((className) => {
        result.set(className.trim(), obj[2]);
      });
    } else {
      result.set(obj[1].trim(), obj[2]);
    }
  });
  return result;
};

const checkFillStyle = (stringContent: string) => {
  const color = [...stringContent.matchAll(/fill:(?!url)(.+?)[;"]/gi)];
  if (color?.[0]?.[1]) {
    return true;
  }
  return false;
};

const checkFillClass = (stringContent: string, colorClass: Map<string, string>) => {
  const arrayClass = stringContent.trim().split(" ");

  for (const item of arrayClass) {
    if (colorClass.has(item)) {
      return true;
    }
  }
  return false;
};

const checkFillNotExist = (
  xmlContent: Record<string, any>,
  colorClass: Map<string, string>,
  isRoot = true
) => {
  const tagsNeedCheck: string[] = ['g', 'path', 'circle', 'polygon', 'ellipse', 'rect', 'polyline'];

  let isPathColorNotExit = false;

  const svg = isRoot ? xmlContent.children[0].children : xmlContent;

  for (const child of svg) {
    if (!tagsNeedCheck.includes(child.tagName)) {
      continue;
    }

    // check color in style
    const style = child.properties.style;
    if (style) {
      if (checkFillStyle(style)) {
        continue;
      }
    }

    // check color in class
    const classProp = child.properties.class;
    if (classProp) {
      if (checkFillClass(classProp, colorClass)) {
        continue;
      }
    }

    // check color in fill
    const fill = child.properties.fill;

    if (child.tagName === "g") {
      if (!fill) {
        if (child.children.length) {
          isPathColorNotExit = checkFillNotExist(child.children, colorClass, false) as boolean;
          if (isPathColorNotExit) {
            break;
          }
        }
      }
    } else if (['path', 'circle', 'polygon', 'ellipse', 'rect', 'polyline'].includes(child.tagName)) {
      if (!fill) {
        isPathColorNotExit = true;
        break;
      }
    }
  }
  return isPathColorNotExit;
};

const checkExistDefaultColor = (contents: string) => {
  try {
    const colorClass = getColorsMapClass(contents, "fill");
    const xml = parse(contents);

    if (xml) {
      return checkFillNotExist(xml, colorClass);
    }
  } catch (e) {
    console.log("error parse svg", e);
  }
  return false;
};

const getClass = (contents: string) => {
  const pattern = /class *= *"([^"]*)"/gi;
  const matches = [...contents.matchAll(pattern)];
  if (!matches?.length) {
    return [];
  }
  const result: string[] = [];
  matches.forEach(value => {
    result.push(...value[1].split(' '));
  })
  return result;
};

const getRectsOutOfDefs = (contents: string, rects: string[]) => {
  const regexr = /<defs.*?<\/defs>/gi;
  const defs = contents.match(regexr);

  if (!defs?.length) {
    return rects;
  }

  const rectOutOfDefs: string[] = [];
  for (const rect of rects) {
    let valid = true;
    for (const def of defs) {
      if (def.indexOf(rect) >= 0) {
        valid = false;
        break;
      }
    }
    if (valid) {
      rectOutOfDefs.push(rect);
    }
  }
  return rectOutOfDefs;
};

const getColorFromAttrStyle = (contents: string, type: "fill" | "stroke") => {
  const regexr = /style *= *"([^"]*)"/gi;
  const matches = contents.match(regexr);

  if (!matches) {
    return [];
  }

  const result: string[] = [];
  matches.forEach((style) => {
    const color = style.match(new RegExp(type + ':(?!url)(.+?)[;"]'));
    if (color?.[1]) {
      result.push(color[1]);
    }
  });
  return result;
};

const getColorsFromAttr = (contents: string, attr: string) => {
  const pattern = new RegExp(attr + ' *= *"([^"]*)', 'gi');
  const result = [...contents.matchAll(pattern)];
  if (!result?.length) {
    return [];
  }
  return result.map(item => item[1]);
};

const changeElementNoneColor = (contents: string, typeElement = "rect") => {
  contents = contents.replace(/\n|\r|\t/g, " ");
  const regexr = new RegExp("<" + typeElement + ".+?/>", "gi");

  const colorMapClass = new Map();

  types.forEach((type) => {
    const colorsMap = getColorsMapClass(contents, type as "fill" | "stroke");
    colorsMap.forEach((value, key) => colorMapClass.set(key, value));
  });

  const matches = contents.match(regexr);
  if (!matches?.length) {
    return [contents, false];
  }

  const rectOutOfDefs = getRectsOutOfDefs(contents, matches);

  if (!rectOutOfDefs?.length) {
    return [contents, true];
  }

  rectOutOfDefs.forEach((rect) => {
    const className = getClass(rect) as string[];
    if (className?.length) {
      if (colorMapClass.has(className[0])) {
        return;
      }
    }

    if (
      getColorFromAttrStyle(rect, types[0]).length > 0 ||
      getColorFromAttrStyle(rect, types[1]).length > 0
    ) {
      return;
    }

    if (
      getColorsFromAttr(rect, types[0]).length > 0 ||
      getColorsFromAttr(rect, types[1]).length > 0
    ) {
      return;
    }

    const newRect = rect.replace('<' + typeElement + '', '<' + typeElement + ' fill="#000000"');
    contents = contents.replace(rect, newRect);
  });

  return [contents, true];
};

const getColorsFromFilterElements = (contents: string): string[] => {
  const FILTER_COLOR_ATTRIBUTES = [
    'flood-color', // feFlood element
    'lighting-color', // feDiffuseLighting, feSpecularLighting
    'stop-color', // stop elements in gradients
  ];

  const extractColorFromAttribute = (filterBlock: string, attributeName: string) => {
    const pattern = new RegExp(attributeName + '\\s*=\\s*"([^"]+)"', 'gi');
    const matches = [...filterBlock.matchAll(pattern)];
    return matches.map((match) => match[1]);
  };

  // Extract all <filter> blocks from SVG content
  const filterBlockPattern = /<filter[\s\S]*?<\/filter>/gi;
  const filterBlocks: RegExpMatchArray | null = contents.match(filterBlockPattern);

  if (!filterBlocks) {
    return [];
  }

  // Extract colors from each filter block
  const colors: string[] = [];
  filterBlocks.forEach((filterBlock) => {
    FILTER_COLOR_ATTRIBUTES.forEach((attr) => {
      const foundColors = extractColorFromAttribute(filterBlock, attr);
      foundColors.forEach((color) => {
        if (colors.indexOf(color) === -1) {
          colors.push(color);
        }
      });
    });
  });

  return colors;
};

const getListColorsFromSVGWithoutDefault = (contents: string): ListColorsFromSVG => {
  const classWithColor = new Map();
  const colorFromAttr: string[] = [];
  const colorFromStyle: string[] = [];
  // COR-4432
  const colorFromFilter: string[] = getColorsFromFilterElements(contents);
  const hasColorFromFilter: boolean = colorFromFilter.length > 0;

  const classes = getClass(contents);

  const data = changeElementNoneColor(contents, "rect");
  contents = data[0] as string;

  let result: string[] = [];

  types.forEach((type) => {
    classWithColor.set(type, getColorsMapClass(contents, type));
    colorFromAttr.push(...getColorsFromAttr(contents, type));
    colorFromStyle.push(...getColorFromAttrStyle(contents, type));
  });

  classes.forEach((className) => {
    classWithColor.forEach((classOfColor) => {
      if (classOfColor.has(className)) {
        result.push(classOfColor.get(className));
      }
    });
  });

  result = [...result, ...colorFromAttr, ...colorFromStyle, ...colorFromFilter];

  result = result.filter((v) => {
    return v !== "" && v !== "transparent" && v !== "none" && typeof v === "string";
  });

  const colorInfo = hasColorFromFilter ? { hasColorFromFilter } : undefined;

  return {
    colors: result,
    colorInfo,
  }
};

export const getColors = async (contents: string) => {
  const run = async (): Promise<{ contents: string } & ListColorsFromSVG> => {
    contents = contents.replace(/\n|\r|\t/g, " ");

    if (checkExistDefaultColor(contents)) {
      if (shouldAddDefaultField(contents)) {
        contents = contents.replace("<svg", '<svg fill="#000000"');
      }
    }
  
    const { colors, colorInfo } = getListColorsFromSVGWithoutDefault(contents);
    const listColors: string[] = [];
    colors.forEach((color: string) => {
      const value = color.trim();
      if (value === "none" || value.indexOf("url") >= 0) {
        return;
      }
      listColors.push(value);
    });
  
    if (contents.indexOf("Created with Fabric.js") >= 0) {
      return { colors: listColors, contents, colorInfo };
    } else {
      return { colors: [...new Set(listColors)], contents, colorInfo };
    }
  }
  
  return await performTaskWithTimeLimit(run) as { contents: string } & ListColorsFromSVG;
};

export const getShapeSubTypeMigrate = (originSvg: string) => {
  const subTypeMap: Record<string, string> = {
    rectangle: '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><rect width="300" height="300"/></g>',
    circle: '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><circle cx="150" cy="150" r="150"/></g>',
    triangle: '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><polygon points="150 0 0 259.8 300 259.8 150 0"/></g>',
    heart: '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><path d="M150,55.2C168.6,18.4,187.5,0,225,0a75,75,0,0,1,75,74.1c0,73.5-75,147.6-150,221.7C75,221.7,0,147.6,0,74.1A75,75,0,0,1,75,0C112.5,0,131.4,18.5,150,55.2Z"/></g>',
    'five-point-star': '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><polygon points="150 0 196.4 93.9 300 108.9 225 182.1 242.7 285.2 150 236.5 57.3 285.2 75 182.1 0 108.9 103.7 93.9 150 0"/></g>',
    'six-point-star': '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><polygon points="129.9 0 167.4 85.1 259.8 75 204.9 150.1 259.8 225 167.4 215 129.9 300 92.4 215 0 225 54.9 150.1 0 75 92.4 85.1 129.9 0"/></g>',
    bang: '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><path d="M300,72.2l-76.9,9.5L236.8,29,202,61.5,182.3,0,147.5,64.1,116.7,8.7,105.8,53.6,52.9,1.6,69.5,71.9,0,67.8,56.4,119,24.1,144.1l43.2,9.7L52.9,215.3l54.7-34,23.1,60,15.4-64.9L178.8,213l2.6-40.8,79.2,48.4-35.4-67.8,53.5-10.5-38-26.1Z"/></g>',
    'paw-print': '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><path d="M149.88,111.84c-46.2,0-111.7,71.5-111.7,116.5,0,20.3,14.9,32.5,41.7,32.5,28.5,0,47.2-14.9,70-14.9s41.9,14.9,70,14.9,41.7-12.1,41.7-32.5C261.68,183.34,196.08,111.84,149.88,111.84Zm-85.6-7.4a37.84,37.84,0,0,0-41.7-29.8,32.88,32.88,0,0,0-20.9,41.6h0a19.78,19.78,0,0,0,1.2,3.1,37.84,37.84,0,0,0,41.7,29.8,32.92,32.92,0,0,0,20.9-41.6C65.08,106.44,64.68,105.44,64.28,104.44Zm49.3-12c18-4.8,27-29.8,20.1-54.4S106.58-3.86,88.48.74s-27,29-20.1,54.4,27.1,42,45.2,37.3Zm163.7-17.8a37.84,37.84,0,0,0-41.7,29.8,33,33,0,0,0,16.7,43.5,17.55,17.55,0,0,0,3.2,1.2,37.84,37.84,0,0,0,41.7-29.8,33,33,0,0,0-16.7-43.5A20.82,20.82,0,0,0,277.28,74.64Zm-91,17.8c18,4.8,38.1-11.9,44.7-37.1s-1.7-49.8-19.7-54.5-38.1,11.9-44.7,37.1,1.8,49.8,19.7,54.5Z"/></g>',
    arrow: '<g id="Layer_1-2-2-2" data-name="Layer 1-2-2"><polygon points="300 131.2 168.8 262.5 168.8 187.5 0 187.5 0 75 168.8 75 168.8 0 300 131.2"/></g>',
    gem: '<polygon points="169.85 238.31 84.92 300 0 238.31 0 61.69 84.92 0 169.85 61.69 169.85 238.31"/>',
    'diamond-cards': '<polygon points="173.2 150 86.6 300 0 150 86.6 0 173.2 150"/>',
    'diamond-gem': '<polygon points="300 80.08 150 236.21 0 80.08 62 0 238 0 300 80.08"/>',
    tag: '<path d="M0 3477 l0 -2362 558 -558 557 -557 795 0 795 0 558 558 557 557 0 2363 0 2362 -1910 0 -1910 0 0 -2363z',
    quatrefoil: '<path d="M0,150c0-0.2,0-0.3,0-0.6c3.6-2.7,6.8-5.7,9.7-8.9c4.5-5,8-10.6,9.8-17.1c2-6.6,1.7-13.3,0.3-19.9c-1.5-7.2-3.4-14.3-5-21.5',
    arch: '<path d="M463.68,1368.63V1167.48a98.33,98.33,0,0,1,75.88-95.9c49.34-11.66,99.75,16.2,116,64.09a97.45,97.45,0,0,1,5.2,31.43v201.53Z',
  };
  for (const key in subTypeMap) {
    if (originSvg.includes(subTypeMap[key])) {
      return key;
    }
  }  
  return undefined;
}