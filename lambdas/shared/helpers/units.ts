import { PixelDensityUnit } from "@shared/API";

export const TRIM_MARKS_SIZE = 20; // 0.06 inches

export const LINE_THICKNESS = 4;

export const TRIM_MARKS_SIZE_SPACE_BETWEEN_DESIGNS = Math.round(TRIM_MARKS_SIZE / 2); // 0.06 inches

export const TRIM_MARKS_VIEW = 75; // 0.06 inches

export const CHROMIUM_DEFAULT_PPI = 96;

export const LINUX_DEFAULT_PPI = 72;

export const RATIO_PPI_BETWEEN_LINUX_AND_CHROMIUM = LINUX_DEFAULT_PPI / CHROMIUM_DEFAULT_PPI;

/**
 * Converts the outputPixelsPerUnit value to PPI using the original unit (fromUnit)
 * @param resolution - OutputPixelsPerUnit value from the original OutputMeta
 * @param pixelDensityUnit - previous unit of measurement for the design page (cm, in)
 * @returns the resolution converted to pixels per inch (PPI)
 */
export const convertPixelPerInch = (ppi: number, pixelDensityUnit: PixelDensityUnit) => {
  return pixelDensityUnit === PixelDensityUnit.centimeters ? (ppi * 2.54) : ppi;
}

export const getPdfZoomValue = (pixelsPerInch: number) => {
  const defaultPPI = CHROMIUM_DEFAULT_PPI;
  const scaleBydesignPPI = defaultPPI / pixelsPerInch;
  const scaleByDefaultPPI = pixelsPerInch / defaultPPI;
  const scale = (defaultPPI < pixelsPerInch) ? scaleBydesignPPI : scaleByDefaultPPI;
  console.log(`getPdfZoomValue: scale: ${scale}, pixelsPerInch: ${pixelsPerInch}`);
  return Number(scale);
}

export function convertPxToPoint(length = 0): number {
  return +(length * 0.75).toFixed(3);
}

export function convertPointToPx(length: number): number {
  return +(length * (1 / 0.75)).toFixed(3);
}

export function getFontSize(length: number, pixelsPerUnit: number) {
  return convertPointToPx(convertPxToPoint(length)) * (pixelsPerUnit / 96);
}
