import { CapturedPhoto, FrameConfig, PlacedSticker, PlacedCaption, PaperTexture, DoodleStroke, PhotoCrop } from '../types';
import { getFilter, applyCanvasOverlay } from './filters';
import { drawCustomStickerOnCanvas } from './stickers';
import { isMemoryLayout, memoryLayoutSize, renderMemoryLayout } from './memoryFrameLayouts';

// Helper to load HTMLImageElement from data URL
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

// Draw an image centered with "cover" aspect ratio and optional border radius
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number = 0,
  crop?: PhotoCrop
) {
  ctx.save();
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.clip();
  }

  const imgRatio = img.width / img.height;
  const targetRatio = width / height;
  let renderWidth = width;
  let renderHeight = height;

  if (imgRatio > targetRatio) {
    renderWidth = height * imgRatio;
  } else {
    renderHeight = width / imgRatio;
  }

  const zoom = Math.max(1, crop?.zoom ?? 1);
  renderWidth *= zoom;
  renderHeight *= zoom;

  const maxPanX = Math.max(0, (renderWidth - width) / 2);
  const maxPanY = Math.max(0, (renderHeight - height) / 2);
  const panX = Math.max(-1, Math.min(1, crop?.offsetX ?? 0)) * maxPanX;
  const panY = Math.max(-1, Math.min(1, crop?.offsetY ?? 0)) * maxPanY;
  const offsetX = x - (renderWidth - width) / 2 + panX;
  const offsetY = y - (renderHeight - height) / 2 + panY;

  ctx.drawImage(img, offsetX, offsetY, renderWidth, renderHeight);
  ctx.restore();
}

// Draw decorative washi tape
function drawWashiTape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  angle: number,
  color: string = 'rgba(254, 240, 138, 0.75)'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.15)';
  ctx.shadowBlur = 4;
  ctx.fillRect(-w / 2, -h / 2, w, h);

  // Jagged edges
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(-w / 2, -h / 2, 4, h);
  ctx.fillRect(w / 2 - 4, -h / 2, 4, h);
  ctx.restore();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return;
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) current = next;
    else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  const shown = lines.slice(0, 3);
  shown.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });
}

// Draw subtle paper textures (cream grain, gingham, lace border, polka dots)
function drawPaperTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  texture: PaperTexture | undefined
) {
  if (!texture || texture === 'plain') return;

  ctx.save();
  if (texture === 'gingham') {
    const size = 44;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let x = 0; x < width; x += size * 2) {
      ctx.fillRect(x, 0, size, height);
    }
    ctx.fillStyle = 'rgba(251, 207, 232, 0.22)';
    for (let y = 0; y < height; y += size * 2) {
      ctx.fillRect(0, y, width, size);
    }
  } else if (texture === 'polka') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    const step = 52;
    for (let y = 24; y < height; y += step) {
      const offset = (Math.floor(y / step) % 2) * (step / 2);
      for (let x = 24 + offset; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (texture === 'lace') {
    // Soft scalloped lace trim along all four edges
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const r = 18;
    for (let x = r; x < width; x += r * 1.7) {
      ctx.beginPath();
      ctx.arc(x, 0, r, 0, Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, height, r, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    for (let y = r; y < height; y += r * 1.7) {
      ctx.beginPath();
      ctx.arc(0, y, r, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width, y, r, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.fill();
    }
    // Inner stitched line
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.strokeRect(24, 24, width - 48, height - 48);
  } else if (texture === 'cream-grain') {
    ctx.fillStyle = 'rgba(31, 29, 29, 0.025)';
    for (let i = 0; i < 650; i++) {
      // Deterministic pseudo-random dots so preview doesn't flicker
      const px = ((i * 7919) % 1000) / 1000 * width;
      const py = ((i * 6271) % 1000) / 1000 * height;
      ctx.fillRect(px, py, 2, 2);
    }
  }
  ctx.restore();
}

// High resolution canvas composition engine
export async function renderCompositionToCanvas(
  photos: CapturedPhoto[],
  frameConfig: FrameConfig,
  stickers: PlacedSticker[] = [],
  captions: PlacedCaption[] = [],
  doodles: DoodleStroke[] = []
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const photoCount = photos.length;
  const layout = frameConfig.layoutId;

  // Compute canvas resolution based on layout
  let canvasWidth = 1000;
  let canvasHeight = 2200;

  if (isMemoryLayout(layout)) {
    const size = memoryLayoutSize(layout);
    canvasWidth = size.width;
    canvasHeight = size.height;
  } else if (layout === 'classic-strip') {
    canvasWidth = 900;
    canvasHeight = photoCount === 6 ? 2700 : photoCount === 4 ? 2200 : 1800;
  } else if (layout === 'six-shot-strip') {
    canvasWidth = 1200;
    canvasHeight = 1800;
  } else if (layout === 'minimal-grid') {
    canvasWidth = 1400;
    canvasHeight = photoCount <= 4 ? 1500 : 1900;
  } else if (layout === 'contact-sheet') {
    canvasWidth = 1200;
    canvasHeight = 1600;
  } else if (layout === 'polaroid-stack') {
    canvasWidth = 1200;
    canvasHeight = 1600;
  } else if (layout === 'scrapbook') {
    canvasWidth = 1300;
    canvasHeight = 1650;
  } else if (layout === 'y2k-collage') {
    canvasWidth = 1200;
    canvasHeight = 1700;
  } else if (layout === 'modern-editorial') {
    canvasWidth = 1200;
    canvasHeight = 1800;
  } else if (layout === 'film-roll') {
    canvasWidth = 1600;
    canvasHeight = photoCount <= 2 ? 980 : 1180;
  } else if (layout === 'journal-page') {
    canvasWidth = 1200;
    canvasHeight = 1600;
  } else if (layout === 'ribbon-frame') {
    canvasWidth = 1100;
    canvasHeight = 1500;
  } else if (layout === 'album-spread') {
    canvasWidth = 1600;
    canvasHeight = 1200;
  } else if (photoCount === 1) {
    canvasWidth = 1000;
    canvasHeight = 1350;
  }

  canvas.width = canvasWidth;
  canvas.height = canvasHeight;

  // 1. Draw Background
  ctx.fillStyle = frameConfig.backgroundColor;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Subtle paper texture
  drawPaperTexture(ctx, canvasWidth, canvasHeight, frameConfig.paperTexture);

  // Background subtle border or grain if dark/kraft
  if (frameConfig.backgroundColor === '#18181B' || frameConfig.backgroundColor === '#1F1D1D') {
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, canvasWidth - 12, canvasHeight - 12);
  }

  // Load all photo images
  const loadedImages = await Promise.all(
    photos.map(async (photo) => {
      const src = photo.filteredDataUrl || photo.originalDataUrl;
      const img = await loadImage(src);
      return { photo, img };
    })
  );

  // 2. Render Layout Specific photo positions
  if (layout === 'classic-strip') {
    const padX = 70;
    const headerH = 140;
    const footerH = 220;
    const availableH = canvasHeight - headerH - footerH;
    const gap = frameConfig.photoGap;
    const photoW = canvasWidth - padX * 2;
    const photoH = (availableH - gap * (photoCount - 1)) / photoCount;

    // Header: page name, then Kept
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 28px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.subtitle, canvasWidth / 2, 75);

    ctx.font = '500 18px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#6F6560';
    ctx.fillText(frameConfig.title, canvasWidth / 2, 108);

    // Photos
    loadedImages.forEach(({ photo, img }, index) => {
      const py = headerH + index * (photoH + gap);

      // Render photo with filter applied onto temporary offscreen
      renderFilteredPhotoToCanvas(
        ctx,
        img,
        padX,
        py,
        photoW,
        photoH,
        photo,
        frameConfig.borderRadius,
        frameConfig.borderColor,
        frameConfig.borderWidth
      );
    });

    // Footer date only, so the page name is printed once
    const footerY = canvasHeight - footerH + 60;
    if (frameConfig.showDateStamp) {
      ctx.font = '600 22px "Caveat", cursive';
      ctx.fillStyle = frameConfig.dateStampColor || '#C97B74';
      ctx.fillText(frameConfig.dateStampText, canvasWidth / 2, footerY);
    }
  } else if (layout === 'six-shot-strip' || layout === 'minimal-grid') {
    // 2-column or 3-column clean grid
    const cols = photoCount === 1 ? 1 : photoCount > 4 ? 2 : 2;
    const rows = Math.ceil(photoCount / cols);
    const pad = photoCount === 1 ? 120 : 65;
    const topBar = 130;
    const bottomBar = 150;
    const gap = frameConfig.photoGap;

    const cellW = (canvasWidth - pad * 2 - gap * (cols - 1)) / cols;
    const cellH = (canvasHeight - topBar - bottomBar - gap * (rows - 1)) / rows;

    // Header: page name, then Kept
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 32px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.subtitle, canvasWidth / 2, 72);

    ctx.font = '500 18px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#6F6560';
    ctx.fillText(frameConfig.title, canvasWidth / 2, 104);

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = pad + col * (cellW + gap);
      const py = topBar + row * (cellH + gap);

      renderFilteredPhotoToCanvas(
        ctx,
        img,
        px,
        py,
        cellW,
        cellH,
        photo,
        frameConfig.borderRadius,
        frameConfig.borderColor,
        frameConfig.borderWidth
      );
    });

    // Bottom Date & Series
    if (frameConfig.showDateStamp || frameConfig.seriesLabel) {
      const stampParts = [
        frameConfig.seriesLabel ? frameConfig.seriesLabel.toUpperCase() : '',
        frameConfig.showDateStamp ? frameConfig.dateStampText : '',
      ].filter(Boolean);
      ctx.fillStyle = frameConfig.dateStampColor || '#C97B74';
      ctx.font = '600 22px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.fillText(stampParts.join('  •  '), canvasWidth / 2, canvasHeight - 55);
    }
  } else if (layout === 'contact-sheet') {
    // Retro film contact sheet: black borders, sprocket dots & frame labels
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Film header
    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 26px "Nunito Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`KODAK SAFETY FILM 400 • ${frameConfig.title.toUpperCase()}`, 60, 60);

    const cols = photoCount === 1 ? 1 : photoCount > 4 ? 3 : 2;
    const rows = Math.ceil(photoCount / cols);
    const padX = photoCount === 1 ? 100 : 60;
    const topY = 100;
    const gap = 30;
    const cellW = (canvasWidth - padX * 2 - gap * (cols - 1)) / cols;
    const cellH = (canvasHeight - topY - 140 - gap * (rows - 1)) / rows;

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = padX + col * (cellW + gap);
      const py = topY + row * (cellH + gap);

      // Photo frame number
      ctx.fillStyle = '#F59E0B';
      ctx.font = '16px "VT323", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`▶ ${String(idx + 1).padStart(2, '0')}A`, px, py - 8);

      renderFilteredPhotoToCanvas(
        ctx,
        img,
        px,
        py,
        cellW,
        cellH,
        photo,
        4,
        '#27272A',
        2
      );
    });

    // Bottom film strip markings
    ctx.fillStyle = '#F59E0B';
    ctx.font = '20px "VT323", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`• • • EXP ${photoCount} / ${photoCount} • • • ${frameConfig.title.toUpperCase()} • • •`, canvasWidth / 2, canvasHeight - 45);
  } else if (layout === 'polaroid-stack' || layout === 'scrapbook') {
    // Tilted instant cards with washi tape & handwritten stickers
    const isScrapbook = layout === 'scrapbook';
    const topY = 120;
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 30px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.subtitle, canvasWidth / 2, 70);

    const tilts = [-4, 3.5, -2.5, 4, -3, 2];
    const tapeColors = ['rgba(254, 240, 138, 0.8)', 'rgba(251, 207, 232, 0.8)', 'rgba(233, 213, 255, 0.8)', 'rgba(167, 243, 208, 0.8)'];

    // Place photos as Polaroid cards
    const cols = photoCount === 1 ? 1 : photoCount <= 4 ? 2 : 3;
    const rows = Math.ceil(photoCount / cols);
    const padX = photoCount === 1 ? 130 : 70;
    const gap = 45;
    const cardW = (canvasWidth - padX * 2 - gap * (cols - 1)) / cols;
    const cardH = cardW * (photoCount === 1 ? 1.16 : 1.25);

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = padX + col * (cardW + gap) + cardW / 2;
      const cy = topY + row * (cardH + gap) + cardH / 2;
      const tilt = isScrapbook ? tilts[idx % tilts.length] : (idx % 2 === 0 ? -1.5 : 1.5);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((tilt * Math.PI) / 180);

      // Card shadow
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;

      // Card white body
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
      ctx.shadowColor = 'transparent';

      // Inner photo
      const innerMargin = 16;
      const innerW = cardW - innerMargin * 2;
      const innerH = cardH - innerMargin - 65;
      const innerX = -cardW / 2 + innerMargin;
      const innerY = -cardH / 2 + innerMargin;

      // Draw photo
      renderFilteredPhotoToCanvas(
        ctx,
        img,
        innerX,
        innerY,
        innerW,
        innerH,
        photo,
        2,
        '#E4E4E7',
        1
      );

      // Polaroid bottom stays quiet so the page title is printed once.
      ctx.fillStyle = '#6F6560';
      ctx.font = '600 18px "Nunito Sans", sans-serif';
      ctx.textAlign = 'center';

      // Washi tape on corners if scrapbook
      if (isScrapbook) {
        drawWashiTape(ctx, -cardW / 2 + 10, -cardH / 2 + 5, 60, 22, -15, tapeColors[idx % tapeColors.length]);
      }

      ctx.restore();
    });

    ctx.font = '500 16px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#6F6560';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.title, canvasWidth / 2, canvasHeight - 50);
    if (frameConfig.showDateStamp) {
      ctx.fillStyle = frameConfig.dateStampColor || '#C97B74';
      ctx.font = '600 22px "Caveat", cursive';
      ctx.fillText(frameConfig.dateStampText, canvasWidth / 2, canvasHeight - 22);
    }
  } else if (layout === 'film-roll') {
    // Realistic 35mm film: dark rebate, sprocket holes, frame numbers
    ctx.fillStyle = '#14110F';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const sprocket = (y: number) => {
      ctx.fillStyle = '#E8DCC8';
      for (let x = 28; x < canvasWidth - 20; x += 52) {
        ctx.beginPath();
        ctx.roundRect(x, y, 22, 16, 3);
        ctx.fill();
      }
    };
    sprocket(22);
    sprocket(canvasHeight - 38);

    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 22px "VT323", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`KODAK 400  ·  ${frameConfig.title.toUpperCase()}`, 36, 78);
    ctx.textAlign = 'right';
    ctx.fillText(frameConfig.showDateStamp ? frameConfig.dateStampText : '', canvasWidth - 36, 78);

    const cols = photoCount <= 4 ? Math.max(1, photoCount) : 3;
    const rows = Math.ceil(photoCount / cols);
    const padX = 48;
    const topY = 108;
    const gap = 22;
    const cellW = (canvasWidth - padX * 2 - gap * (cols - 1)) / cols;
    const cellH = (canvasHeight - topY - 120 - gap * (rows - 1)) / rows;

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = padX + col * (cellW + gap);
      const py = topY + row * (cellH + gap);
      ctx.fillStyle = '#F59E0B';
      ctx.font = '18px "VT323", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${String(idx + 1).padStart(2, '0')}A`, px, py - 8);

      renderFilteredPhotoToCanvas(ctx, img, px, py, cellW, cellH, photo, 2, '#2A2420', 2);
    });

    ctx.fillStyle = '#F59E0B';
    ctx.font = '20px "VT323", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.subtitle, canvasWidth / 2, canvasHeight - 62);
  } else if (layout === 'journal-page') {
    // Diary page: lined paper, tape, handwritten title
    ctx.fillStyle = frameConfig.backgroundColor || '#FBF6EE';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    drawPaperTexture(ctx, canvasWidth, canvasHeight, 'cream-grain');

    ctx.strokeStyle = 'rgba(180, 140, 120, 0.18)';
    ctx.lineWidth = 2;
    for (let y = 180; y < canvasHeight - 80; y += 42) {
      ctx.beginPath();
      ctx.moveTo(90, y);
      ctx.lineTo(canvasWidth - 70, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(196, 92, 106, 0.28)';
    ctx.beginPath();
    ctx.moveTo(78, 70);
    ctx.lineTo(78, canvasHeight - 50);
    ctx.stroke();

    ctx.fillStyle = '#2A2422';
    ctx.font = '600 42px "Fraunces", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(frameConfig.subtitle, 110, 110);
    ctx.font = '500 20px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#6F6560';
    ctx.fillText(frameConfig.title, 110, 148);

    const cols = photoCount === 1 ? 1 : 2;
    const rows = Math.ceil(photoCount / cols);
    const padX = 120;
    const topY = 190;
    const gap = 36;
    const noteReserve = frameConfig.note ? 220 : 140;
    const cellW = (canvasWidth - padX * 2 - gap * (cols - 1)) / cols;
    const cellH = Math.min(420, (canvasHeight - topY - noteReserve - gap * (rows - 1)) / rows);

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = padX + col * (cellW + gap);
      const py = topY + row * (cellH + gap);
      const tilt = idx % 2 === 0 ? -1.4 : 1.6;

      ctx.save();
      ctx.translate(px + cellW / 2, py + cellH / 2);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.shadowColor = 'rgba(40, 24, 20, 0.16)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#FFFcf8';
      ctx.fillRect(-cellW / 2 - 10, -cellH / 2 - 10, cellW + 20, cellH + 20);
      ctx.shadowColor = 'transparent';
      renderFilteredPhotoToCanvas(ctx, img, -cellW / 2, -cellH / 2, cellW, cellH, photo, 4, '#E8D9CC', 1);
      drawWashiTape(ctx, 0, -cellH / 2 - 4, 78, 22, idx % 2 === 0 ? -8 : 7, 'rgba(231, 200, 196, 0.88)');
      ctx.restore();
    });

    if (frameConfig.note) {
      ctx.fillStyle = '#2A2422';
      ctx.font = '600 32px "Caveat", cursive';
      ctx.textAlign = 'left';
      const note = frameConfig.note.trim();
      const maxWidth = canvasWidth - 200;
      const words = note.split(/\s+/);
      const lines: string[] = [];
      let current = '';
      words.forEach((word) => {
        const next = current ? `${current} ${word}` : word;
        if (ctx.measureText(next).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = next;
        }
      });
      if (current) lines.push(current);
      lines.slice(0, 3).forEach((line, idx) => {
        ctx.fillText(line, 110, canvasHeight - 168 + idx * 36);
      });
    }

    if (frameConfig.showDateStamp) {
      ctx.fillStyle = frameConfig.dateStampColor || '#C97B74';
      ctx.font = '600 28px "Caveat", cursive';
      ctx.textAlign = 'right';
      ctx.fillText(frameConfig.dateStampText, canvasWidth - 80, canvasHeight - 56);
    }
  } else if (layout === 'ribbon-frame') {
    ctx.fillStyle = frameConfig.backgroundColor || '#FFF1F2';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    drawPaperTexture(ctx, canvasWidth, canvasHeight, frameConfig.paperTexture || 'lace');

    // Satin ribbon across the top
    ctx.fillStyle = '#F9A8D4';
    ctx.fillRect(0, 54, canvasWidth, 46);
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2 - 28, 54);
    ctx.lineTo(canvasWidth / 2, 100);
    ctx.lineTo(canvasWidth / 2 + 28, 54);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2 - 28, 100);
    ctx.lineTo(canvasWidth / 2, 54);
    ctx.lineTo(canvasWidth / 2 + 28, 100);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9F1239';
    ctx.font = 'italic 40px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.title, canvasWidth / 2, 168);
    ctx.font = '500 20px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#9D174D';
    ctx.fillText(frameConfig.subtitle, canvasWidth / 2, 204);

    const cols = photoCount === 1 ? 1 : 2;
    const rows = Math.ceil(photoCount / cols);
    const pad = 90;
    const topY = 240;
    const gap = 28;
    const cellW = (canvasWidth - pad * 2 - gap * (cols - 1)) / cols;
    const cellH = (canvasHeight - topY - 130 - gap * (rows - 1)) / rows;

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = pad + col * (cellW + gap);
      const py = topY + row * (cellH + gap);
      ctx.save();
      ctx.shadowColor = 'rgba(159, 18, 57, 0.12)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(px - 10, py - 10, cellW + 20, cellH + 20, 18);
      ctx.fill();
      ctx.restore();
      renderFilteredPhotoToCanvas(ctx, img, px, py, cellW, cellH, photo, 14, '#FBCFE8', 2);
    });

    ctx.fillStyle = '#BE185D';
    ctx.font = 'bold 28px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('kept with love ♡', canvasWidth / 2, canvasHeight - 58);
  } else if (layout === 'album-spread') {
    // Open photo album: two pages, cream gutter, small captions
    ctx.fillStyle = '#EFE6DA';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.fillStyle = '#FBF7F1';
    ctx.fillRect(28, 28, canvasWidth / 2 - 40, canvasHeight - 56);
    ctx.fillRect(canvasWidth / 2 + 12, 28, canvasWidth / 2 - 40, canvasHeight - 56);

    const gutter = ctx.createLinearGradient(canvasWidth / 2 - 18, 0, canvasWidth / 2 + 18, 0);
    gutter.addColorStop(0, 'rgba(80, 50, 40, 0.08)');
    gutter.addColorStop(0.5, 'rgba(80, 50, 40, 0.22)');
    gutter.addColorStop(1, 'rgba(80, 50, 40, 0.08)');
    ctx.fillStyle = gutter;
    ctx.fillRect(canvasWidth / 2 - 18, 28, 36, canvasHeight - 56);

    if (photoCount <= 1 && loadedImages[0]) {
      const { photo, img } = loadedImages[0];
      const pageX = 64;
      const pageW = canvasWidth / 2 - 112;
      const topY = 64;
      const photoH = canvasHeight - topY - 72;

      ctx.save();
      ctx.shadowColor = 'rgba(40, 24, 20, 0.14)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(pageX - 12, topY - 12, pageW + 24, photoH + 24);
      ctx.restore();
      renderFilteredPhotoToCanvas(ctx, img, pageX, topY, pageW, photoH, photo, 4, '#E8D9CC', 1);

      const rightCenter = canvasWidth / 2 + 12 + (canvasWidth / 2 - 40) / 2;
      ctx.fillStyle = '#2A2422';
      ctx.font = '600 40px "Fraunces", Georgia, serif';
      ctx.textAlign = 'center';
      wrapCanvasText(ctx, frameConfig.subtitle, rightCenter, canvasHeight / 2 - 36, canvasWidth / 2 - 140, 48);
      ctx.font = '500 20px "Nunito Sans", sans-serif';
      ctx.fillStyle = '#6F6560';
      ctx.fillText(frameConfig.title, rightCenter, canvasHeight / 2 + 36);
      if (frameConfig.note) {
        ctx.font = '500 20px "Nunito Sans", sans-serif';
        ctx.fillStyle = '#2A2422';
        wrapCanvasText(ctx, frameConfig.note, rightCenter, canvasHeight / 2 + 84, canvasWidth / 2 - 160, 28);
      }
      if (frameConfig.showDateStamp) {
        ctx.fillStyle = frameConfig.dateStampColor || '#C97B74';
        ctx.font = '600 26px "Caveat", cursive';
        ctx.fillText(frameConfig.dateStampText, rightCenter, canvasHeight - 78);
      }
    } else {
      ctx.fillStyle = '#2A2422';
      ctx.font = '600 34px "Fraunces", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(frameConfig.subtitle, canvasWidth / 2, 78);
      ctx.font = '500 18px "Nunito Sans", sans-serif';
      ctx.fillStyle = '#6F6560';
      ctx.fillText(frameConfig.title, canvasWidth / 2, 108);

      const leftCount = Math.ceil(photoCount / 2);
      loadedImages.forEach(({ photo, img }, idx) => {
        const onLeft = idx < leftCount;
        const local = onLeft ? idx : idx - leftCount;
        const pageCount = onLeft ? leftCount : photoCount - leftCount;
        const pageX = onLeft ? 64 : canvasWidth / 2 + 48;
        const pageW = canvasWidth / 2 - 112;
        const topY = 132;
        const gap = 18;
        const cellH = (canvasHeight - topY - 78 - gap * (pageCount - 1)) / Math.max(1, pageCount);
        const py = topY + local * (cellH + gap);

        ctx.save();
        ctx.shadowColor = 'rgba(40, 24, 20, 0.14)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(pageX - 8, py - 8, pageW + 16, cellH + 16);
        ctx.restore();
        renderFilteredPhotoToCanvas(ctx, img, pageX, py, pageW, Math.max(40, cellH - 16), photo, 4, '#E8D9CC', 1);
      });

      if (frameConfig.showDateStamp) {
        ctx.fillStyle = frameConfig.dateStampColor || '#C97B74';
        ctx.font = '600 22px "Caveat", cursive';
        ctx.textAlign = 'center';
        ctx.fillText(frameConfig.dateStampText, canvasWidth / 2, canvasHeight - 42);
      }
    }
  } else if (isMemoryLayout(layout)) {
    renderMemoryLayout(ctx, canvasWidth, canvasHeight, loadedImages, frameConfig, renderFilteredPhotoToCanvas);
  } else {
    // y2k-collage or modern-editorial
    const pad = photoCount === 1 ? 120 : 80;
    const topBar = 150;
    const cols = photoCount === 1 ? 1 : photoCount > 4 ? 3 : 2;
    const rows = Math.ceil(photoCount / cols);
    const gap = 35;
    const cellW = (canvasWidth - pad * 2 - gap * (cols - 1)) / cols;
    const cellH = (canvasHeight - topBar - 150 - gap * (rows - 1)) / rows;

    // Title
    ctx.fillStyle = frameConfig.backgroundColor === '#18181B' ? '#FFFFFF' : '#18181B';
    ctx.font = layout === 'y2k-collage' ? '800 42px "Nunito Sans", sans-serif' : 'italic 38px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frameConfig.title, canvasWidth / 2, 85);

    ctx.font = '500 18px "Nunito Sans", sans-serif';
    ctx.fillStyle = frameConfig.backgroundColor === '#18181B' ? '#A1A1AA' : '#6B7280';
    ctx.fillText(frameConfig.subtitle, canvasWidth / 2, 120);

    loadedImages.forEach(({ photo, img }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = pad + col * (cellW + gap);
      const py = topBar + row * (cellH + gap);

      renderFilteredPhotoToCanvas(
        ctx,
        img,
        px,
        py,
        cellW,
        cellH,
        photo,
        frameConfig.borderRadius,
        frameConfig.borderColor,
        frameConfig.borderWidth
      );
    });

    if (frameConfig.showDateStamp || frameConfig.seriesLabel) {
      const stampParts = [
        frameConfig.seriesLabel ? frameConfig.seriesLabel.toUpperCase() : '',
        frameConfig.showDateStamp ? frameConfig.dateStampText : '',
      ].filter(Boolean);
      ctx.fillStyle = frameConfig.dateStampColor || '#E11D48';
      ctx.font = '22px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stampParts.join('  •  '), canvasWidth / 2, canvasHeight - 50);
    }
  }

  // 3. Render User Placed Stickers
  stickers.forEach((st) => {
    const sx = (st.x / 100) * canvasWidth;
    const sy = (st.y / 100) * canvasHeight;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((st.rotation * Math.PI) / 180);
    ctx.scale(st.scale, st.scale);

    if (st.svgType) {
      drawCustomStickerOnCanvas(ctx, st.svgType, 96);
    } else if (st.emoji) {
      ctx.font = '64px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.emoji, 0, 0);
    }
    ctx.restore();
  });

  // 4. Render User Placed Captions
  captions.forEach((cap) => {
    const cx = (cap.x / 100) * canvasWidth;
    const cy = (cap.y / 100) * canvasHeight;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((cap.rotation * Math.PI) / 180);

    ctx.font = `bold ${cap.fontSize * 1.5}px "${cap.fontFamily}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (cap.backgroundColor) {
      const metrics = ctx.measureText(cap.text);
      const paddingX = 20;
      const paddingY = 12;
      ctx.fillStyle = cap.backgroundColor;
      ctx.beginPath();
      ctx.roundRect(
        -metrics.width / 2 - paddingX,
        -cap.fontSize - paddingY,
        metrics.width + paddingX * 2,
        cap.fontSize * 2 + paddingY * 2,
        8
      );
      ctx.fill();
    }

    ctx.fillStyle = cap.color;
    ctx.fillText(cap.text, 0, 0);
    ctx.restore();
  });

  // 5. Render Hand-Drawn Doodle Strokes
  doodles.forEach((stroke) => {
    if (stroke.points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width * (canvasWidth / 380);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    stroke.points.forEach((pt, idx) => {
      const px = (pt.x / 100) * canvasWidth;
      const py = (pt.y / 100) * canvasHeight;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  });

  return canvas;
}

// Render individual filtered photo with borders and overlays
export function renderFilteredPhotoToCanvas(
  targetCtx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  photo: CapturedPhoto,
  borderRadius: number,
  borderColor: string,
  borderWidth: number
) {
  // Create offscreen canvas for exact filter processing
  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const offCtx = offscreen.getContext('2d');
  if (!offCtx) return;
  offCtx.imageSmoothingEnabled = true;
  offCtx.imageSmoothingQuality = 'high';

  const filterDef = getFilter(photo.filterId);
  const filterString = filterDef.cssFilter(photo.filterIntensity ?? 80);

  // Apply CSS filter if not 'none'
  if (filterString && filterString !== 'none') {
    offCtx.filter = filterString;
  }

  // Draw image cover into offscreen
  drawImageCover(offCtx, img, 0, 0, w, h, 0, photo.crop);

  // Reset filter for subsequent overlay passes
  offCtx.filter = 'none';

  // Apply visual overlays (grain, vignette, VHS, light leak, date stamp)
  if (filterDef.overlay) {
    applyCanvasOverlay(offCtx, w, h, filterDef.overlay, photo.filterIntensity ?? 80);
  }

  // Draw result to target canvas with border radius & border stroke
  targetCtx.save();
  if (borderRadius > 0) {
    targetCtx.beginPath();
    targetCtx.roundRect(x, y, w, h, borderRadius);
    targetCtx.clip();
  }

  targetCtx.drawImage(offscreen, x, y);

  if (borderWidth > 0 && borderColor) {
    targetCtx.strokeStyle = borderColor;
    targetCtx.lineWidth = borderWidth * 2; // Clip clips half
    targetCtx.beginPath();
    targetCtx.roundRect(x, y, w, h, borderRadius);
    targetCtx.stroke();
  }
  targetCtx.restore();
}

/** Same filter and overlay path the strip uses, returned as a JPEG preview. */
export async function renderPhotoPreview(
  photo: CapturedPhoto,
  width = 720,
  height = 540
): Promise<string> {
  const img = await loadImage(photo.filteredDataUrl || photo.originalDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) return photo.originalDataUrl;

  renderFilteredPhotoToCanvas(
    ctx,
    img,
    0,
    0,
    canvas.width,
    canvas.height,
    photo,
    0,
    'transparent',
    0
  );

  return canvas.toDataURL('image/jpeg', 0.86);
}

/**
 * Wraps a rendered strip/card onto a 1080x1920 (9:16) IG Story aesthetic backdrop.
 */
export async function renderStoryCardCanvas(
  photos: CapturedPhoto[],
  frameConfig: FrameConfig,
  stickers: PlacedSticker[] = [],
  captions: PlacedCaption[] = [],
  doodles: DoodleStroke[] = []
): Promise<HTMLCanvasElement> {
  const stripCanvas = await renderCompositionToCanvas(photos, frameConfig, stickers, captions, doodles);
  const story = document.createElement('canvas');
  story.width = 1080;
  story.height = 1920;
  const ctx = story.getContext('2d');
  if (!ctx) return stripCanvas;

  if (photos[0]) {
    const backdrop = await loadImage(photos[0].filteredDataUrl || photos[0].originalDataUrl);
    ctx.save();
    ctx.filter = 'blur(28px)';
    drawImageCover(ctx, backdrop, -40, -40, 1160, 2000, 0, photos[0].crop);
    ctx.restore();
    ctx.fillStyle = 'rgba(253, 251, 247, 0.42)';
    ctx.fillRect(0, 0, 1080, 1920);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, '#FFF1F2');
    grad.addColorStop(0.5, '#FDFBF7');
    grad.addColorStop(1, '#F3E8FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);
    drawPaperTexture(ctx, 1080, 1920, 'cream-grain');
  }

  // Fit strip cleanly inside 1080x1920 with generous breathing room
  const maxW = 860;
  const maxH = 1580;
  const scale = Math.min(maxW / stripCanvas.width, maxH / stripCanvas.height);
  const drawW = stripCanvas.width * scale;
  const drawH = stripCanvas.height * scale;
  const drawX = (1080 - drawW) / 2;
  const drawY = (1920 - drawH) / 2 - 20;

  ctx.save();
  ctx.shadowColor = 'rgba(31, 29, 29, 0.18)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.drawImage(stripCanvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Tiny watermark at bottom
  ctx.fillStyle = 'rgba(31, 29, 29, 0.55)';
  ctx.font = '700 26px "Caveat", cursive';
  ctx.textAlign = 'center';
  ctx.fillText('kept on this device', 540, 1850);

  return story;
}
