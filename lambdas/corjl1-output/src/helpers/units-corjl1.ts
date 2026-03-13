import { DesignUnit } from '@shared/API';

export const TRIM_MARKS_SIZE = 20; // 0.06 inches

export const convertResolutionToPPI = (resolution: number, fromUnit: DesignUnit) => {
  let ppi = resolution;
  if (fromUnit === DesignUnit.inches || fromUnit === DesignUnit.pixels) {
    ppi = resolution;
  }

  if (fromUnit === DesignUnit.centimeters) {
    ppi = resolution * 2.54;
  }

  if (fromUnit === DesignUnit.millimeters) {
    ppi = resolution * 25.4;
  }
  return Math.round(ppi);
};

export const getPdfZoomValue = (pixelsPerInch: number, defaultTypePPI: 'chromium' | 'screenshot') => {
  const CHROMIUM_DEFAULT_PPI = 96;
  const SCREENSHOT_DEFAULT_PPI = 72;
  let defaultPPI = CHROMIUM_DEFAULT_PPI;
  switch (defaultTypePPI) {
    case 'screenshot':
      defaultPPI = SCREENSHOT_DEFAULT_PPI;
      break;
    default:
      break;
  }
  return defaultPPI < pixelsPerInch ? defaultPPI / pixelsPerInch : pixelsPerInch / defaultPPI;
};
