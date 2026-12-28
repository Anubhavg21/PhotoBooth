import { Keep, keepsInYear } from './keeps';
import { monthKey, monthLabel, printedDate } from './memoryTitle';
import { PRODUCT_NAME } from './product';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function renderYearAlbum(keeps: Keep[], year: number): Promise<HTMLCanvasElement[]> {
  const pages = keepsInYear(keeps, year);
  if (pages.length === 0) {
    throw new Error('Keep a page in that year first.');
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
  coverCtx.font = '600 72px "Fraunces", Georgia, serif';
  coverCtx.textAlign = 'center';
  coverCtx.fillText(String(year), cover.width / 2, 800);
  coverCtx.font = '500 28px "Nunito Sans", sans-serif';
  coverCtx.fillStyle = '#6F6560';
  coverCtx.fillText(`${pages.length} ${pages.length === 1 ? 'page' : 'pages'} kept`, cover.width / 2, 870);
  coverCtx.fillText(PRODUCT_NAME, cover.width / 2, 920);
  coverCtx.fillStyle = '#C97B74';
  coverCtx.font = '600 28px "Caveat", cursive';
  coverCtx.fillText('A year, bound', cover.width / 2, 980);
  canvases.push(cover);

  const months = new Map<string, Keep[]>();
  pages.forEach((keep) => {
    const key = monthKey(keep.createdAt);
    const list = months.get(key) || [];
    list.push(keep);
    months.set(key, list);
  });

  for (const monthPages of months.values()) {
    const divider = document.createElement('canvas');
    divider.width = 1400;
    divider.height = 1800;
    const dividerCtx = divider.getContext('2d');
    if (!dividerCtx) throw new Error('Canvas unavailable');
    dividerCtx.fillStyle = '#EFE6DC';
    dividerCtx.fillRect(0, 0, divider.width, divider.height);
    dividerCtx.fillStyle = '#2A2422';
    dividerCtx.font = '600 56px "Fraunces", Georgia, serif';
    dividerCtx.textAlign = 'center';
    dividerCtx.fillText(monthLabel(monthPages[0].createdAt), divider.width / 2, 860);
    dividerCtx.fillStyle = '#6F6560';
    dividerCtx.font = '500 26px "Nunito Sans", sans-serif';
    dividerCtx.fillText(
      `${monthPages.length} ${monthPages.length === 1 ? 'page' : 'pages'}`,
      divider.width / 2,
      920
    );
    canvases.push(divider);

    for (let i = 0; i < monthPages.length; i += 2) {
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

      const pair = monthPages.slice(i, i + 2);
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
  }

  return canvases;
}
