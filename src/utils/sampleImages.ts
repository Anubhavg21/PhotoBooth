const SAMPLE_FILES = [
  '/samples/window-light.jpg',
  '/samples/just-us.jpg',
  '/samples/golden-hour.jpg',
  '/samples/matcha-walk.jpg',
  '/samples/ribbon-day.jpg',
  '/samples/moonlit.jpg',
];

/** Realistic film-style photos used for homepage, sample albums, and filter previews. */
export function createSamplePhoto(seed: number, _title?: string, _subtitle?: string): string {
  return SAMPLE_FILES[Math.abs(seed) % SAMPLE_FILES.length];
}

export const SAMPLE_SHOTS = [
  { title: 'window light', subtitle: 'coffee & sunlight' },
  { title: 'just us', subtitle: 'picnic afternoon' },
  { title: 'golden hour', subtitle: 'keep forever' },
  { title: 'matcha walk', subtitle: 'slow afternoon' },
  { title: 'ribbon day', subtitle: 'soft sunday' },
  { title: 'moonlit', subtitle: 'quiet night' },
];
