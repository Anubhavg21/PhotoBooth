import { CapturedPhoto } from '../types';
import { renderCompositionToCanvas } from './canvasExport';
import { defaultLayoutForCount } from './frameCatalog';
import { Keep } from './keeps';
import { buildPageConfig } from './pageStyles';

export function storedPhotos(keep: Keep): CapturedPhoto[] {
  return keep.photos?.filter((photo) => Boolean(photo.originalDataUrl)) || [];
}

export async function reprintKeepPage(keep: Keep, photos = storedPhotos(keep)): Promise<string> {
  if (photos.length === 0) {
    throw new Error('This older page has no stored photos to reprint.');
  }
  const layoutId = keep.layoutId || defaultLayoutForCount(photos.length);
  const lookId = keep.lookId || photos[0]?.filterId || 'porcelain';
  const styled = photos.map((photo) => ({
    ...photo,
    filterId: lookId,
    filterIntensity: photo.filterIntensity ?? 85,
    motionFrames: undefined,
  }));
  const canvas = await renderCompositionToCanvas(
    styled,
    buildPageConfig(layoutId, keep.memoryTitle, keep.showDateStamp ?? true, keep.createdAt, keep.note),
    [],
    []
  );
  return canvas.toDataURL('image/jpeg', 0.92);
}

export function swapStoredPhotos(photos: CapturedPhoto[], fromIndex: number, toIndex: number): CapturedPhoto[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= photos.length ||
    toIndex >= photos.length
  ) {
    return photos;
  }
  const next = [...photos];
  const hold = next[fromIndex];
  next[fromIndex] = next[toIndex];
  next[toIndex] = hold;
  return next;
}
