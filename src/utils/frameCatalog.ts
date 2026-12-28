import { LayoutId } from '../types';

export type FrameGroup = 'all' | 'page';

export const FRAME_CATALOG: {
  id: LayoutId;
  name: string;
  desc: string;
  group: Exclude<FrameGroup, 'all'>;
}[] = [
  { id: 'instant-note', name: 'Paper margin', desc: 'A large print, extra photos in a small row', group: 'page' },
  { id: 'duo-split', name: 'Two photos', desc: 'Side by side, or a grid if there are more', group: 'page' },
  { id: 'minimal-grid', name: 'Quiet grid', desc: 'Every photo in an even two-column grid', group: 'page' },
  { id: 'polaroid-stack', name: 'Instant photo', desc: 'Instant prints with the name and date below', group: 'page' },
  { id: 'journal-page', name: 'Journal page', desc: 'Lined paper, the photos, and a short note', group: 'page' },
  { id: 'album-spread', name: 'Album spread', desc: 'Photos on both sides of an open album', group: 'page' },
  { id: 'classic-strip', name: 'Film strip', desc: 'Photos stacked in a simple strip', group: 'page' },
  { id: 'locket', name: 'Locket', desc: 'A heart crop, extra photos below if needed', group: 'page' },
  { id: 'oval-cameo', name: 'Oval', desc: 'An oval portrait, extra photos in a row', group: 'page' },
  { id: 'postcard', name: 'Postcard', desc: 'Photos on the left, a written side on the right', group: 'page' },
  { id: 'story-page', name: 'Story page', desc: 'A tall page with photos above the name', group: 'page' },
  { id: 'washi-polaroid', name: 'Taped print', desc: 'A taped instant print, extra photos in a row', group: 'page' },
];

export function defaultLayoutForCount(count: number): LayoutId {
  if (count <= 1) return 'instant-note';
  if (count === 2) return 'duo-split';
  if (count === 3) return 'journal-page';
  return 'minimal-grid';
}
