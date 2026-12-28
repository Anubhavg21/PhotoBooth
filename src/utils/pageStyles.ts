import { FrameConfig, LayoutId } from '../types';
import { printedDate } from './memoryTitle';
import { FRAME_CATALOG } from './frameCatalog';
import { PRODUCT_NAME } from './product';

export function pageStyleName(layoutId: LayoutId): string {
  return FRAME_CATALOG.find((item) => item.id === layoutId)?.name || 'Album page';
}

export function buildPageConfig(
  layoutId: LayoutId,
  memoryTitle: string,
  showDateStamp = true,
  stampedAt?: number,
  note?: string
): FrameConfig {
  const aspectRatio: FrameConfig['aspectRatio'] =
    layoutId === 'classic-strip' || layoutId === 'story-page' ? 'strip' : 'portrait';

  return {
    layoutId,
    backgroundColor: '#F6F1EA',
    borderColor: '#2A2422',
    borderWidth: 0,
    borderRadius: 8,
    photoGap: 14,
    aspectRatio,
    paperTexture: 'cream-grain',
    title: PRODUCT_NAME,
    subtitle: memoryTitle,
    showDateStamp,
    dateStampText: printedDate(stampedAt ? new Date(stampedAt) : new Date()),
    dateStampColor: '#C97B74',
    dateStampFont: 'hand',
    note: note?.trim() || undefined,
  };
}
