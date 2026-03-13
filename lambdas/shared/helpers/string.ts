import * as crypto from 'crypto';

export function stripFirstDirectory(path: string): string {
  return path.replace(/^.+?[/]/, '');
}

export function randomString(prefixDir = false, charCount = 8): string { 
  const randomString = crypto.randomBytes(charCount).toString('hex');
  if (prefixDir === true) {
    return randomString.substring(0, 2) + '/' + randomString;
  }
  return randomString;
}

export function generateKey(length = 10) {
  let result = '';
  const characters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const charactersLength = characters.length;
  // eslint-disable-next-line no-plusplus
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
}

export function alias(name: string) {
  return name.trim().toLocaleLowerCase().replace(/\s/g, '-');
}

export function kebaCase(string: string) {
  return string.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();
}

export function camelize(string: string): string {
  // eslint-disable-next-line arrow-body-style
  return string.replace(/-+(.)?/g, (match, character): string => {
    return character ? character.toUpperCase() : '';
  });
}
export function capitalize(string: string, firstLetterOnly: boolean): string {
  return string.charAt(0).toUpperCase()
    + (firstLetterOnly ? string.slice(1) : string.slice(1).toLowerCase());
}

export function capitalizeEachWord(string: string): string {
  return string.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase());
}

export function toPascalCase(string: string): string {
  return camelize(capitalize(string, false));
}


export function lowerCase(string = '') {
  return string.toLowerCase();
}

export function upperCase(string = '') {
  return string.toLocaleUpperCase();
}

export function upperCaseFirst(string = '') {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

export function toSpaceSeparated(string: string): string {
  return string.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
}

/**
 * Prepares & sanitizes the output file title by removing whitespace and non-alphanumeric chars
 * We concatenate an ID # to this name if the file contains multiple pages
 * @param title String file name
 * @param separator not currently used
 * @returns the prepared output file name 
 */
export function slug(title: string, separator?: string): string {
	if(typeof separator == 'undefined') separator = '-';

	// Convert all dashes/underscores into separator
	const flip = separator == '-' ? '_' : '-';
	title = title.replace(flip, separator);

	// Remove all characters that are not the separator, letters, numbers, or whitespace.
	title = title.replace(new RegExp('[^a-zA-Z0-9_' + separator + '\\s]', 'g'), '-');

	// Replace all separator characters and whitespace by a single separator
	title = title.replace(new RegExp('[' + separator + '\\s]+', 'g'), separator);
	return title.replace(new RegExp('^[' + separator + '\\s]+|[' + separator + '\\s]+$', 'g'),'');
}

export function extractFirstLetters(name: string) {
  return (name ? name.split(/-|\s/).map((v) => v.charAt(0)).join(' ') : undefined);
}


export function parseAttributes<T>(attributesString?: string | null, ignoreProperties:string[] = []): T {
  if (!attributesString) {
    return <T>{};
  }
  let attributes: { [key: string]: string } = {};
  try {
    attributes = JSON.parse(attributesString);
  } catch {
    const regex = /([a-zA-Z]+)=(\[[^\]]*]|.*?)[,}]/g;
    attributesString.replace(regex, (_, key, val) => {
      if (/^-?\d+(\.\d+)?$/.test(val)) {
        // eslint-disable-next-line no-param-reassign
        val = Number(val);
      } else if (/^\[.*\]$/.test(val)) {
        if (key === 'colors') {
          const mat = val.match(/\[(.*?)]/);
          if (mat && mat[1] === '') {
            // eslint-disable-next-line no-param-reassign
            val = [];
          } else {
            // eslint-disable-next-line no-param-reassign
            val = (mat && mat[1]?.split(', ').map((color: string) => color.trim())) || [];
          }
        } else {
          // eslint-disable-next-line no-param-reassign
          val = val
            .replace(/^\[(.*)\]$/, '$1')
            .split(/, */);
        }
      }
      attributes[key] = val;
      return '';
    });
  }
  ignoreProperties.forEach((property:string) => {
    delete attributes[property];
  });
  return <T><unknown>attributes;
}

export function getNameFromFile(fileName = ''): string {
  return fileName?.slice(0, fileName.lastIndexOf('.')) || '';
}

export function decodeURICatch(uri: string): string {
  try {
    return decodeURIComponent(uri);
  } catch (e) {
    return uri;
  }
}

export function getBytesSizeOfString(str: string): number {
  return Buffer.byteLength(str, 'utf8');
}

export function replaceNthRegex(input: string, regExp: RegExp, matchIndexFunc: Function, transform: Function) {
  let count = 0;
  return input.replace(regExp, (match) => (matchIndexFunc(++count) ? transform(match) : match));
}

export function getBytesSizeOfBuffer(buff: Buffer) {
  return Buffer.byteLength(buff);
}

export function uuid() {
  let dt = new Date().getTime();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.round(((dt + Math.random() * 16) % 16) || 0);
    dt = Math.floor(dt / 16);
    return (c === 'x' ? r : ((r && 0x3) || 0x8)).toString(16);
  });
}

export function jsonParse(value?: any) {
  try {
    return JSON.parse(value ?? '{}');
  } catch (error) {
    return value;
  }
}

export function isSvgHasFontFace(content: string): boolean {
  const patterns: RegExp[] = [
    /@font-face\s*\{[^}]*\}/i,
    /<font-face\s+[^>]*>/i,
    /<font-face\s*\/>/i,
    /font-family:\s*["']font\d+["']/i,
  ];
  return patterns.some((pattern) => pattern.test(content));
}

export function countBase64ImagesInSvg(svgContent: string): number {
  const base64ImagePattern =
    /<image[^>]*(?:xlink:href|href|src)\s*=\s*["']?\s*data:\s*image\/[^;]+;\s*base64\s*,[^"'>\s]*/gi;
  const matches = svgContent.match(base64ImagePattern) || [];
  return matches.length;
}
