import { Keep } from './keeps';
import { monthLabel, printedDate } from './memoryTitle';
import { PRODUCT_NAME } from './product';

const SHEET_W = 1400;
const SHEET_H = 1800;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.width - sw) / 2;
  const sy = Math.max(0, (img.height - sh) * 0.18);
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawContainPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.min(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.drawImage(img, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let clipped = rest;
        while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(ctx.measureText(rest).width <= maxWidth ? rest : `${clipped}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function coverSlots(count: number, x: number, y: number, w: number, h: number): { x: number; y: number; w: number; h: number }[] {
  const gap = 18;
  if (count <= 1) {
    return [{ x, y, w, h }];
  }
  if (count === 2) {
    const rowH = (h - gap) / 2;
    return [
      { x, y, w, h: rowH },
      { x, y: y + rowH + gap, w, h: rowH },
    ];
  }
  if (count === 3) {
    const topH = Math.round(h * 0.58);
    const bottomH = h - topH - gap;
    const colW = (w - gap) / 2;
    return [
      { x, y, w, h: topH },
      { x, y: y + topH + gap, w: colW, h: bottomH },
      { x: x + colW + gap, y: y + topH + gap, w: colW, h: bottomH },
    ];
  }
  const colW = (w - gap) / 2;
  const rowH = (h - gap) / 2;
  return [
    { x, y, w: colW, h: rowH },
    { x: x + colW + gap, y, w: colW, h: rowH },
    { x, y: y + rowH + gap, w: colW, h: rowH },
    { x: x + colW + gap, y: y + rowH + gap, w: colW, h: rowH },
  ];
}

async function renderCover(pages: Keep[]): Promise<HTMLCanvasElement> {
  const cover = document.createElement('canvas');
  cover.width = SHEET_W;
  cover.height = SHEET_H;
  const ctx = cover.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(0, 0, cover.width, cover.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2A2422';
  ctx.font = '600 92px "Fraunces", Georgia, serif';
  ctx.fillText(monthLabel(pages[0].createdAt), cover.width / 2, 128);

  ctx.font = '500 42px "Nunito Sans", sans-serif';
  ctx.fillStyle = '#6F6560';
  ctx.fillText(`${pages.length} ${pages.length === 1 ? 'page' : 'pages'} kept`, cover.width / 2, 188);

  const shown = pages.slice(0, Math.min(pages.length, 4));
  const images = await Promise.all(shown.map((keep) => loadImage(keep.imageDataUrl)));
  const photoX = 56;
  const photoY = 228;
  const photoW = cover.width - 112;
  const photoH = 1388;
  const slots = coverSlots(shown.length, photoX, photoY, photoW, photoH);

  slots.forEach((slot, idx) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.x, slot.y, slot.w, slot.h);
    ctx.clip();
    ctx.fillStyle = '#E8DDD4';
    ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
    drawCoverPhoto(ctx, images[idx], slot.x, slot.y, slot.w, slot.h);
    ctx.restore();
  });

  ctx.fillStyle = '#6F6560';
  ctx.font = '500 36px "Nunito Sans", sans-serif';
  ctx.fillText(PRODUCT_NAME, cover.width / 2, 1678);
  ctx.fillStyle = '#C97B74';
  ctx.font = '600 44px "Caveat", cursive';
  ctx.fillText(printedDate(new Date(pages[0].createdAt)), cover.width / 2, 1736);

  return cover;
}

async function renderPageSheet(keep: Keep): Promise<HTMLCanvasElement> {
  const sheet = document.createElement('canvas');
  sheet.width = SHEET_W;
  sheet.height = SHEET_H;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#EFE6DC';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(36, 36, sheet.width - 72, sheet.height - 72);

  const img = await loadImage(keep.imageDataUrl);
  const photoX = 72;
  const photoY = 72;
  const photoW = sheet.width - 144;
  const photoH = 1420;
  ctx.fillStyle = '#FFFCF8';
  ctx.fillRect(photoX, photoY, photoW, photoH);
  drawContainPhoto(ctx, img, photoX, photoY, photoW, photoH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2A2422';
  ctx.font = '600 56px "Fraunces", Georgia, serif';
  const titleLines = wrapLines(ctx, keep.memoryTitle, photoW, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, sheet.width / 2, 1568 + idx * 64);
  });

  const metaY = titleLines.length > 1 ? 1708 : 1656;
  ctx.fillStyle = '#6F6560';
  ctx.font = '500 32px "Nunito Sans", sans-serif';
  ctx.fillText(PRODUCT_NAME, sheet.width / 2, metaY);
  ctx.fillStyle = '#C97B74';
  ctx.font = '600 40px "Caveat", cursive';
  ctx.fillText(keep.displayDate || printedDate(new Date(keep.createdAt)), sheet.width / 2, metaY + 52);

  return sheet;
}

export async function renderMonthAlbum(keeps: Keep[], monthKeyValue: string): Promise<HTMLCanvasElement[]> {
  const pages = keeps
    .filter((keep) => {
      const date = new Date(keep.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return key === monthKeyValue;
    })
    .sort((a, b) => a.createdAt - b.createdAt);

  if (pages.length === 0) {
    throw new Error('Keep a page in that month first.');
  }

  const canvases: HTMLCanvasElement[] = [await renderCover(pages)];
  for (const keep of pages) {
    canvases.push(await renderPageSheet(keep));
  }
  return canvases;
}
