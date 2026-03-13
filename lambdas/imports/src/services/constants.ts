export const ASSET_UPLOAD_CONSTANTS = {
  MAX_UPLOAD_RETRIES: 10,
  RETRY_DELAY_MS: 2000,
  FONT_SIMILARITY_THRESHOLD: 40,
  FONT_SIMILARITY_CLOSE_RANGE: 5,
} as const;

export const SHAPE_TYPE_MAPPINGS: Record<string, string> = {
  'ParallelogramRight': 'Parallelogram',
  'ParallelogramLeft': 'Parallelogram',
  'Square': 'Rectangle',
  'RoundedRectangle': 'Rectangle',
};

export const STYLE_DESCRIPTORS = [
  'bold', 'italic', 'regular', 'light', 'medium',
  'thin', 'black', 'condensed', 'extended'
] as const;

export const BLEND_MODES = [
  'multiply', 'screen', 'overlay', 'darken', 'lighten',
  'color-dodge', 'color-burn', 'hard-light', 'soft-light',
  'difference', 'exclusion'
] as const;