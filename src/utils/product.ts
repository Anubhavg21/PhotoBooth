export const PRODUCT_NAME = 'Kept';
export const PRODUCT_TAGLINE = 'A private album for real moments.';
export const FILE_PREFIX = 'kept';
export const LEGACY_APP_IDS = ['kept', 'click-and-keep'] as const;

export function keptFilename(part: string, ext = 'jpg'): string {
  return `${FILE_PREFIX}-${part}.${ext}`;
}
