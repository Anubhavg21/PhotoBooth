import { Keep } from './keeps';
import { monthLabel, printedDate } from './memoryTitle';
import { PRODUCT_NAME } from './product';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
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

  const canvases: HTMLCanvasElement[] = [];
  const cover = document.createElement('canvas');
  cover.width = 1400;
  cover.height = 1800;
  const coverCtx = cover.getContext('2d');
  if (!coverCtx) throw new Error('Canvas unavailable');
  coverCtx.fillStyle = '#F6F1EA';
  coverCtx.fillRect(0, 0, cover.width, cover.height);
  coverCtx.fillStyle = '#2A2422';
  coverCtx.font = '600 64px "Fraunces", Georgia, serif';
  coverCtx.textAlign = 'center';
  coverCtx.fillText(monthLabel(pages[0].createdAt), cover.width / 2, 820);
  coverCtx.font = '500 28px "Nunito Sans", sans-serif';
  coverCtx.fillStyle = '#6F6560';
  coverCtx.fillText(`${pages.length} ${pages.length === 1 ? 'page' : 'pages'} kept`, cover.width / 2, 880);
  coverCtx.fillText(PRODUCT_NAME, cover.width / 2, 930);
  coverCtx.fillStyle = '#C97B74';
  coverCtx.font = '600 28px "Caveat", cursive';
  coverCtx.fillText(printedDate(new Date(pages[0].createdAt)), cover.width / 2, 990);
  canvases.push(cover);

  for (let i = 0; i < pages.length; i += 2) {
    const sheet = document.createElement('canvas');
    sheet.width = 1600;
    sheet.height = 1200;
    const ctx = sheet.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#EFE6DC';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.fillStyle = '#F6F1EA';
    ctx.fillRect(28, 28, sheet.width / 2 - 40, sheet.height - 56);
    ctx.fillRect(sheet.width / 2 + 12, 28, sheet.width / 2 - 40, sheet.height - 56);

    const pair = pages.slice(i, i + 2);
    for (let idx = 0; idx < pair.length; idx++) {
      const keep = pair[idx];
      const img = await loadImage(keep.imageDataUrl);
      const pageX = idx === 0 ? 70 : sheet.width / 2 + 54;
      const pageW = sheet.width / 2 - 130;
      const maxH = 860;
      const scale = Math.min(pageW / img.width, maxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(img, pageX + (pageW - drawW) / 2, 80, drawW, drawH);
      ctx.fillStyle = '#2A2422';
      ctx.font = '600 28px "Fraunces", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(keep.memoryTitle, pageX + pageW / 2, 990);
      ctx.fillStyle = '#6F6560';
      ctx.font = '500 18px "Nunito Sans", sans-serif';
      ctx.fillText(PRODUCT_NAME, pageX + pageW / 2, 1024);
      ctx.fillStyle = '#C97B74';
      ctx.font = '600 22px "Caveat", cursive';
      ctx.fillText(keep.displayDate || printedDate(new Date(keep.createdAt)), pageX + pageW / 2, 1060);
    }
    canvases.push(sheet);
  }

  return canvases;
}
