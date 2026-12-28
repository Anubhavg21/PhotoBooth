import {
  CapturedPhoto,
  DoodleStroke,
  FrameConfig,
  PhotoCrop,
  PlacedCaption,
  PlacedSticker,
} from '../types';
import { renderCompositionToCanvas } from './canvasExport';
import { printedDate } from './memoryTitle';

export type ShareFormat = 'page' | 'story' | 'post' | 'square' | 'dump' | 'lockscreen' | 'carousel';

export const SHARE_FORMATS: { id: ShareFormat; label: string; hint: string }[] = [
  { id: 'page', label: 'Album page', hint: 'The finished page' },
  { id: 'story', label: 'Story', hint: 'Tall story image' },
  { id: 'post', label: 'Post', hint: '4:5 feed photo' },
  { id: 'square', label: 'Square', hint: '1:1 post' },
  { id: 'dump', label: 'Photo dump', hint: 'A few photos together' },
  { id: 'lockscreen', label: 'Lock screen', hint: 'Phone wallpaper' },
  { id: 'carousel', label: 'Carousel', hint: 'Swipeable slides' },
];

export interface ShareMeta {
  title: string;
  subtitle?: string;
  productName?: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function photoSrc(photo: CapturedPhoto): string {
  return photo.filteredDataUrl || photo.originalDataUrl;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  crop?: PhotoCrop
) {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;
  let rw = w;
  let rh = h;
  if (imgRatio > targetRatio) rw = h * imgRatio;
  else rh = w / imgRatio;

  const zoom = Math.max(1, crop?.zoom ?? 1);
  rw *= zoom;
  rh *= zoom;
  const maxPanX = Math.max(0, (rw - w) / 2);
  const maxPanY = Math.max(0, (rh - h) / 2);
  const panX = Math.max(-1, Math.min(1, crop?.offsetX ?? 0)) * maxPanX;
  const panY = Math.max(-1, Math.min(1, crop?.offsetY ?? 0)) * maxPanY;
  ctx.drawImage(img, x - (rw - w) / 2 + panX, y - (rh - h) / 2 + panY, rw, rh);
}

function makeCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

async function loadPhotoImages(photos: CapturedPhoto[]): Promise<Array<{ img: HTMLImageElement; crop?: PhotoCrop }>> {
  return Promise.all(
    photos.map(async (photo) => ({
      img: await loadImage(photoSrc(photo)),
      crop: photo.crop,
    }))
  );
}

function fitCanvas(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  x: number,
  y: number,
  maxW: number,
  maxH: number
) {
  const scale = Math.min(maxW / source.width, maxH / source.height);
  const drawW = source.width * scale;
  const drawH = source.height * scale;
  const drawX = x + (maxW - drawW) / 2;
  const drawY = y + (maxH - drawH) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 29, 0.18)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  ctx.drawImage(source, drawX, drawY, drawW, drawH);
  ctx.restore();
}

async function paintPhotoBackdrop(
  ctx: CanvasRenderingContext2D,
  photos: CapturedPhoto[],
  width: number,
  height: number
) {
  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(0, 0, width, height);
  if (!photos[0]) return;
  const img = await loadImage(photoSrc(photos[0]));
  ctx.save();
  ctx.filter = 'blur(28px)';
  drawCover(ctx, img, -40, -40, width + 80, height + 80, photos[0].crop);
  ctx.restore();
  ctx.fillStyle = 'rgba(246, 241, 234, 0.42)';
  ctx.fillRect(0, 0, width, height);
}

export function shareCaption(title: string, format: ShareFormat, productName = 'Kept'): string {
  const memory = title.trim() || 'Untitled page';
  if (format === 'story') return memory;
  if (format === 'dump') return memory;
  if (format === 'lockscreen') return memory;
  if (format === 'carousel') return memory;
  if (format === 'post' || format === 'square') return `${memory} · ${productName}`;
  return `${memory} · ${productName}`;
}

export async function renderStoryFromImage(
  imageSrc: string,
  meta: ShareMeta
): Promise<HTMLCanvasElement> {
  const img = await loadImage(imageSrc);
  const { canvas, ctx } = makeCanvas(1080, 1920);
  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  ctx.filter = 'blur(28px)';
  drawCover(ctx, img, -40, -40, 1160, 2000);
  ctx.restore();
  ctx.fillStyle = 'rgba(246, 241, 234, 0.42)';
  ctx.fillRect(0, 0, 1080, 1920);

  const maxW = 900;
  const maxH = 1540;
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 29, 0.18)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  ctx.drawImage(img, (1080 - drawW) / 2, 140 + (maxH - drawH) / 2, drawW, drawH);
  ctx.restore();

  ctx.fillStyle = 'rgba(42, 36, 34, 0.72)';
  ctx.font = '600 28px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(meta.title || 'Untitled page', 540, 1760);
  ctx.font = '600 20px "Nunito Sans", sans-serif';
  ctx.fillText(meta.productName || 'Kept', 540, 1810);
  return canvas;
}

export async function renderStoryShare(
  photos: CapturedPhoto[],
  frameConfig: FrameConfig,
  stickers: PlacedSticker[] = [],
  captions: PlacedCaption[] = [],
  doodles: DoodleStroke[] = [],
  meta: ShareMeta
): Promise<HTMLCanvasElement> {
  const page = await renderCompositionToCanvas(photos, frameConfig, stickers, captions, doodles);
  const { canvas, ctx } = makeCanvas(1080, 1920);
  await paintPhotoBackdrop(ctx, photos, 1080, 1920);
  fitCanvas(ctx, page, 90, 140, 900, 1540);
  ctx.fillStyle = 'rgba(42, 36, 34, 0.72)';
  ctx.font = '600 28px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(meta.title || 'Untitled page', 540, 1760);
  ctx.font = '600 20px "Nunito Sans", sans-serif';
  ctx.fillText(meta.productName || 'Kept', 540, 1810);
  return canvas;
}

async function renderFramedPost(
  photos: CapturedPhoto[],
  frameConfig: FrameConfig,
  stickers: PlacedSticker[],
  captions: PlacedCaption[],
  doodles: DoodleStroke[],
  meta: ShareMeta,
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  const page = await renderCompositionToCanvas(photos, frameConfig, stickers, captions, doodles);
  const { canvas, ctx } = makeCanvas(width, height);
  await paintPhotoBackdrop(ctx, photos, width, height);
  fitCanvas(ctx, page, 70, 70, width - 140, height - 180);
  ctx.fillStyle = 'rgba(31, 29, 29, 0.7)';
  ctx.font = '700 30px "Caveat", cursive';
  ctx.textAlign = 'center';
  ctx.fillText(meta.title || 'Untitled page', width / 2, height - 48);
  return canvas;
}

function dumpSlots(count: number): Array<{ x: number; y: number; r: number; w: number; h: number }> {
  if (count <= 1) return [{ x: 250, y: 220, r: -4, w: 580, h: 760 }];
  if (count === 2) {
    return [
      { x: 90, y: 180, r: -8, w: 460, h: 620 },
      { x: 500, y: 420, r: 7, w: 460, h: 620 },
    ];
  }
  if (count === 3) {
    return [
      { x: 80, y: 90, r: -8, w: 420, h: 540 },
      { x: 540, y: 140, r: 6, w: 420, h: 540 },
      { x: 280, y: 620, r: -3, w: 500, h: 620 },
    ];
  }
  return [
    { x: 70, y: 90, r: -8, w: 340, h: 420 },
    { x: 430, y: 70, r: 6, w: 340, h: 420 },
    { x: 250, y: 430, r: -3, w: 340, h: 420 },
    { x: 620, y: 470, r: 7, w: 340, h: 420 },
    { x: 90, y: 760, r: 4, w: 340, h: 420 },
    { x: 470, y: 820, r: -6, w: 340, h: 420 },
  ];
}

export async function renderPhotoDump(
  photos: CapturedPhoto[],
  meta: ShareMeta
): Promise<HTMLCanvasElement> {
  const { canvas, ctx } = makeCanvas(1080, 1350);
  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(0, 0, 1080, 1350);
  const images = await loadPhotoImages(photos.slice(0, 6));
  const slots = dumpSlots(images.length);
  images.forEach((item, idx) => {
    const slot = slots[idx];
    if (!slot) return;
    const cx = slot.x + slot.w / 2;
    const cy = slot.y + slot.h / 2;
    const photoW = slot.w - 40;
    const photoH = slot.h - 100;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((slot.r * Math.PI) / 180);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(40, 24, 20, 0.18)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillRect(-slot.w / 2, -slot.h / 2, slot.w, slot.h);
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.beginPath();
    ctx.rect(-photoW / 2, -slot.h / 2 + 20, photoW, photoH);
    ctx.clip();
    drawCover(ctx, item.img, -photoW / 2, -slot.h / 2 + 20, photoW, photoH, item.crop);
    ctx.restore();
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 26px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(idx === 0 ? meta.title || 'photo dump' : `no. ${idx + 1}`, 0, slot.h / 2 - 28);
    ctx.restore();
  });
  ctx.fillStyle = '#6F6560';
  ctx.font = '600 22px "Nunito Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(meta.productName || 'Kept', 540, 1300);
  return canvas;
}

export async function renderLockScreen(
  photos: CapturedPhoto[],
  meta: ShareMeta
): Promise<HTMLCanvasElement> {
  const { canvas, ctx } = makeCanvas(1080, 1920);
  if (photos[0]) {
    const img = await loadImage(photoSrc(photos[0]));
    drawCover(ctx, img, 0, 0, 1080, 1920, photos[0].crop);
  } else {
    ctx.fillStyle = '#1F1D1D';
    ctx.fillRect(0, 0, 1080, 1920);
  }
  const top = ctx.createLinearGradient(0, 0, 0, 420);
  top.addColorStop(0, 'rgba(20,16,16,0.45)');
  top.addColorStop(1, 'rgba(20,16,16,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, 1080, 420);
  const bottom = ctx.createLinearGradient(0, 1500, 0, 1920);
  bottom.addColorStop(0, 'rgba(20,16,16,0)');
  bottom.addColorStop(1, 'rgba(20,16,16,0.5)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 1500, 1080, 420);

  const now = new Date();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '600 34px "Nunito Sans", sans-serif';
  ctx.fillText(
    printedDate(now),
    540,
    180
  );
  ctx.font = '700 168px "Nunito Sans", sans-serif';
  ctx.fillText(
    now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
    540,
    360
  );
  ctx.font = '700 36px "Caveat", cursive';
  ctx.fillText(meta.title || 'Untitled page', 540, 1780);
  return canvas;
}

export async function renderCarouselSlides(
  photos: CapturedPhoto[],
  meta: ShareMeta
): Promise<HTMLCanvasElement[]> {
  const images = await loadPhotoImages(photos);
  const slides: HTMLCanvasElement[] = [];

  const cover = makeCanvas(1080, 1350);
  await paintPhotoBackdrop(cover.ctx, photos, 1080, 1350);
  cover.ctx.fillStyle = '#2A2422';
  cover.ctx.textAlign = 'center';
  cover.ctx.font = '600 64px "Fraunces", Georgia, serif';
  cover.ctx.fillText(meta.title || 'Recap', 540, 640);
  cover.ctx.font = '600 28px "Nunito Sans", sans-serif';
  cover.ctx.fillStyle = '#6F6560';
  cover.ctx.fillText('Kept', 540, 700);
  slides.push(cover.canvas);

  images.forEach((item, idx) => {
    const slide = makeCanvas(1080, 1350);
    slide.ctx.fillStyle = '#F6F1EA';
    slide.ctx.fillRect(0, 0, 1080, 1350);
    slide.ctx.fillStyle = '#FFFFFF';
    slide.ctx.fillRect(70, 70, 940, 1120);
    slide.ctx.save();
    slide.ctx.beginPath();
    slide.ctx.rect(100, 100, 880, 980);
    slide.ctx.clip();
    drawCover(slide.ctx, item.img, 100, 100, 880, 980, item.crop);
    slide.ctx.restore();
    slide.ctx.fillStyle = '#1F1D1D';
    slide.ctx.font = '700 32px "Caveat", cursive';
    slide.ctx.textAlign = 'center';
    slide.ctx.fillText(`${meta.title || 'kept'}  ·  ${idx + 1}/${images.length}`, 540, 1240);
    slides.push(slide.canvas);
  });

  return slides;
}

export async function renderShareFormat(
  format: ShareFormat,
  photos: CapturedPhoto[],
  frameConfig: FrameConfig,
  stickers: PlacedSticker[] = [],
  captions: PlacedCaption[] = [],
  doodles: DoodleStroke[] = [],
  meta: ShareMeta
): Promise<HTMLCanvasElement> {
  if (format === 'story') {
    return renderStoryShare(photos, frameConfig, stickers, captions, doodles, meta);
  }
  if (format === 'post') {
    return renderFramedPost(photos, frameConfig, stickers, captions, doodles, meta, 1080, 1350);
  }
  if (format === 'square') {
    return renderFramedPost(photos, frameConfig, stickers, captions, doodles, meta, 1080, 1080);
  }
  if (format === 'dump') {
    return renderPhotoDump(photos, meta);
  }
  if (format === 'lockscreen') {
    return renderLockScreen(photos, meta);
  }
  if (format === 'carousel') {
    const slides = await renderCarouselSlides(photos, meta);
    return slides[0];
  }
  return renderCompositionToCanvas(photos, frameConfig, stickers, captions, doodles);
}

export async function renderRecapFromPages(
  pages: Array<{ imageDataUrl: string; memoryTitle: string }>,
  format: 'story' | 'dump',
  title: string
): Promise<HTMLCanvasElement> {
  const photos: CapturedPhoto[] = pages.map((page, idx) => ({
    id: `recap_${idx}`,
    originalDataUrl: page.imageDataUrl,
    filterId: 'original',
    filterIntensity: 0,
    timestamp: Date.now(),
  }));
  const meta: ShareMeta = { title, productName: 'Kept', subtitle: title };
  if (format === 'dump') return renderPhotoDump(photos, meta);

  const dump = await renderPhotoDump(photos, meta);
  const { canvas, ctx } = makeCanvas(1080, 1920);
  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(0, 0, 1080, 1920);
  fitCanvas(ctx, dump, 70, 180, 940, 1480);
  ctx.fillStyle = 'rgba(42, 36, 34, 0.72)';
  ctx.font = '600 28px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title || 'Recap', 540, 1760);
  ctx.font = '600 20px "Nunito Sans", sans-serif';
  ctx.fillText('Kept', 540, 1810);
  return canvas;
}
