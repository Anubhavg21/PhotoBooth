import { CapturedPhoto, FrameConfig, LayoutId, PhotoCrop } from '../types';

export type LoadedPhoto = { photo: CapturedPhoto; img: HTMLImageElement };

export type DrawPhotoFn = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  photo: CapturedPhoto,
  borderRadius: number,
  borderColor: string,
  borderWidth: number
) => void;

export const MEMORY_LAYOUT_IDS: LayoutId[] = [
  'postcard',
  'ticket-stub',
  'love-letter',
  'clothesline',
  'locket',
  'pressed-flowers',
  'calendar-page',
  'cassette',
  'vinyl-sleeve',
  'boarding-pass',
  'yearbook',
  'magazine-cover',
  'memory-box',
  'stamp-sheet',
  'picnic-blanket',
  'window-pane',
  'birthday-card',
  'heart-collage',
  'museum-label',
  'matchbook',
  'photocard',
  'oval-cameo',
  'circle-keep',
  'instant-note',
  'booth-grid',
  'washi-polaroid',
  'story-page',
  'duo-split',
  'ribbon-polaroid',
  'heart-polaroid',
];

export function isMemoryLayout(layout: LayoutId): boolean {
  return MEMORY_LAYOUT_IDS.includes(layout);
}

export function memoryLayoutSize(layout: LayoutId): { width: number; height: number } {
  switch (layout) {
    case 'postcard':
    case 'ticket-stub':
    case 'boarding-pass':
    case 'cassette':
    case 'matchbook':
    case 'duo-split':
      return { width: 1500, height: 1000 };
    case 'vinyl-sleeve':
    case 'magazine-cover':
    case 'locket':
    case 'heart-collage':
    case 'oval-cameo':
    case 'circle-keep':
    case 'heart-polaroid':
      return { width: 1200, height: 1400 };
    case 'photocard':
      return { width: 1000, height: 1500 };
    case 'story-page':
      return { width: 1080, height: 1920 };
    case 'clothesline':
    case 'picnic-blanket':
    case 'booth-grid':
      return { width: 1600, height: 1100 };
    default:
      return { width: 1200, height: 1600 };
  }
}

function fillPaper(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

function titleBlock(
  ctx: CanvasRenderingContext2D,
  frame: FrameConfig,
  x: number,
  y: number,
  color = '#2A2422',
  align: CanvasTextAlign = 'center'
) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.font = '600 40px "Fraunces", Georgia, serif';
  ctx.fillText(frame.subtitle || frame.title, x, y);
  ctx.font = '500 20px "Nunito Sans", sans-serif';
  ctx.fillStyle = color === '#FFFFFF' ? 'rgba(255,255,255,0.75)' : '#6F6560';
  ctx.fillText(frame.title, x, y + 34);
}

function dateLine(ctx: CanvasRenderingContext2D, frame: FrameConfig, x: number, y: number, color = '#C97B74') {
  if (!frame.showDateStamp) return;
  ctx.fillStyle = color;
  ctx.font = '600 24px "Caveat", cursive';
  ctx.textAlign = 'center';
  ctx.fillText(frame.dateStampText, x, y);
}

function extraPhotoRow(
  ctx: CanvasRenderingContext2D,
  loaded: LoadedPhoto[],
  drawPhoto: DrawPhotoFn,
  y: number,
  canvasWidth: number,
  height: number
) {
  if (loaded.length <= 1) return;
  const extras = loaded.slice(1);
  const gap = 16;
  const width = Math.min(220, (canvasWidth - 120 - gap * (extras.length - 1)) / extras.length);
  const total = extras.length * width + (extras.length - 1) * gap;
  let x = (canvasWidth - total) / 2;
  extras.forEach((item) => {
    drawPhoto(ctx, item.img, x, y, width, height, item.photo, 8, '#E8D9CC', 1);
    x += width + gap;
  });
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  loaded: LoadedPhoto[],
  drawPhoto: DrawPhotoFn,
  box: { x: number; y: number; w: number; h: number },
  cols: number,
  gap: number,
  radius = 10
) {
  const count = loaded.length;
  const rows = Math.ceil(count / cols);
  const cellW = (box.w - gap * (cols - 1)) / cols;
  const cellH = (box.h - gap * (rows - 1)) / rows;
  loaded.forEach(({ photo, img }, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const px = box.x + col * (cellW + gap);
    const py = box.y + row * (cellH + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(40, 24, 20, 0.14)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(px - 8, py - 8, cellW + 16, cellH + 16, radius + 4);
    ctx.fill();
    ctx.restore();
    drawPhoto(ctx, img, px, py, cellW, cellH, photo, radius, '#E8D9CC', 1);
  });
}

function shapeCrop(photo: CapturedPhoto, img: HTMLImageElement): PhotoCrop {
  if (photo.crop) return photo.crop;
  if (img.width > img.height * 1.05) {
    return { zoom: 1.42, offsetX: 0, offsetY: 0.28 };
  }
  return { zoom: 1.08, offsetX: 0, offsetY: -0.06 };
}

function drawShapedPhoto(
  drawPhoto: DrawPhotoFn,
  ctx: CanvasRenderingContext2D,
  loaded: LoadedPhoto | undefined,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!loaded) return;
  drawPhoto(ctx, loaded.img, x, y, w, h, { ...loaded.photo, crop: shapeCrop(loaded.photo, loaded.img) }, 0, 'transparent', 0);
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.35);
  ctx.bezierCurveTo(cx, cy, cx - size * 0.5, cy, cx - size * 0.5, cy + size * 0.35);
  ctx.bezierCurveTo(cx - size * 0.5, cy + size * 0.7, cx, cy + size * 0.95, cx, cy + size * 1.15);
  ctx.bezierCurveTo(cx, cy + size * 0.95, cx + size * 0.5, cy + size * 0.7, cx + size * 0.5, cy + size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.5, cy, cx, cy, cx, cy + size * 0.35);
  ctx.closePath();
}

export function renderMemoryLayout(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  loaded: LoadedPhoto[],
  frame: FrameConfig,
  drawPhoto: DrawPhotoFn
) {
  const layout = frame.layoutId;
  const count = loaded.length;
  const cols = count === 1 ? 1 : 2;

  if (layout === 'postcard') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    ctx.strokeStyle = '#C4A484';
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, canvasWidth - 56, canvasHeight - 56);
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(120, 80, 50, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, canvasWidth - 96, canvasHeight - 96);
    ctx.setLineDash([]);

    const photoW = canvasWidth * 0.58;
    drawGrid(ctx, loaded, drawPhoto, { x: 80, y: 90, w: photoW, h: canvasHeight - 200 }, cols, 18, 6);

    ctx.fillStyle = '#2A2422';
    ctx.font = '600 36px "Fraunces", Georgia, serif';
    ctx.textAlign = 'left';
    wrapText(ctx, frame.subtitle || frame.title, photoW + 130, 160, 420, 44);
    ctx.font = '600 22px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#6F6560';
    ctx.fillText(frame.title, photoW + 130, 230);
    ctx.strokeStyle = 'rgba(124, 74, 45, 0.25)';
    for (let y = 360; y < 720; y += 46) {
      ctx.beginPath();
      ctx.moveTo(photoW + 130, y);
      ctx.lineTo(canvasWidth - 90, y);
      ctx.stroke();
    }
    dateLine(ctx, frame, photoW + 280, 860, '#C97B74');
    return;
  }

  if (layout === 'ticket-stub') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFF7ED');
    ctx.fillStyle = '#1F1D1D';
    ctx.fillRect(40, 40, canvasWidth - 80, canvasHeight - 80);
    ctx.fillStyle = '#FFF7ED';
    ctx.fillRect(58, 58, canvasWidth - 116, canvasHeight - 116);
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = '#1F1D1D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.72, 70);
    ctx.lineTo(canvasWidth * 0.72, canvasHeight - 70);
    ctx.stroke();
    ctx.setLineDash([]);

    drawGrid(ctx, loaded, drawPhoto, { x: 90, y: 150, w: canvasWidth * 0.58, h: canvasHeight - 280 }, cols, 16, 8);
    ctx.fillStyle = '#9F1239';
    ctx.font = '800 28px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ADMIT ONE', 90, 120);
    ctx.fillStyle = '#1F1D1D';
    ctx.font = 'italic 34px "Fraunces", Georgia, serif';
    ctx.fillText(frame.title, 90, canvasHeight - 90);

    ctx.save();
    ctx.translate(canvasWidth * 0.84, canvasHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#1F1D1D';
    ctx.font = '800 26px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MEMORY TICKET', 0, 0);
    ctx.font = 'bold 24px "Caveat", cursive';
    ctx.fillText(frame.subtitle, 0, 40);
    ctx.restore();
    dateLine(ctx, frame, canvasWidth * 0.84, canvasHeight - 90, '#9F1239');
    return;
  }

  if (layout === 'love-letter') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F8E8E4');
    ctx.fillStyle = '#F3D2CB';
    ctx.beginPath();
    ctx.moveTo(80, 220);
    ctx.lineTo(canvasWidth / 2, 80);
    ctx.lineTo(canvasWidth - 80, 220);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFF9F6';
    ctx.fillRect(110, 200, canvasWidth - 220, canvasHeight - 280);
    titleBlock(ctx, frame, canvasWidth / 2, 270, '#9F1239');
    drawGrid(ctx, loaded, drawPhoto, { x: 160, y: 330, w: canvasWidth - 320, h: canvasHeight - 500 }, cols, 22, 8);
    ctx.fillStyle = '#BE185D';
    ctx.font = 'bold 32px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('sealed with a little kiss', canvasWidth / 2, canvasHeight - 110);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 70);
    return;
  }

  if (layout === 'clothesline') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F4EFE6');
    ctx.strokeStyle = '#8B7355';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, 210);
    ctx.quadraticCurveTo(canvasWidth / 2, 250, canvasWidth - 60, 210);
    ctx.stroke();
    titleBlock(ctx, frame, canvasWidth / 2, 110);

    const cardW = Math.min(280, (canvasWidth - 160) / Math.max(1, count) - 16);
    const cardH = cardW * 1.22;
    loaded.forEach(({ photo, img }, idx) => {
      const x = 90 + idx * ((canvasWidth - 180) / Math.max(1, count));
      const y = 250 + (idx % 2) * 28;
      ctx.fillStyle = '#D6B48A';
      ctx.fillRect(x + cardW / 2 - 8, 214, 16, 40);
      ctx.save();
      ctx.translate(x + cardW / 2, y + cardH / 2);
      ctx.rotate(((idx % 2 === 0 ? -3 : 3) * Math.PI) / 180);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
      drawPhoto(ctx, img, -cardW / 2 + 12, -cardH / 2 + 12, cardW - 24, cardH - 70, photo, 2, '#E8D9CC', 1);
      ctx.fillStyle = '#1F1D1D';
      ctx.font = 'bold 22px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.fillText(`no. ${idx + 1}`, 0, cardH / 2 - 22);
      ctx.restore();
    });
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 50);
    return;
  }

  if (layout === 'locket') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    ctx.fillStyle = '#E8C9A8';
    ctx.beginPath();
    ctx.arc(canvasWidth / 2, 118, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C9A27A';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(canvasWidth / 2, 118, 28, 0, Math.PI * 2);
    ctx.stroke();

    const heartCx = canvasWidth / 2;
    const heartCy = count > 1 ? 150 : 210;
    const heartSize = count > 1 ? 620 : 760;
    drawHeart(ctx, heartCx, heartCy, heartSize);
    ctx.fillStyle = '#E8B4A2';
    ctx.fill();
    ctx.save();
    const innerCy = heartCy + 28;
    const innerSize = heartSize - 72;
    drawHeart(ctx, heartCx, innerCy, innerSize);
    ctx.clip();
    drawShapedPhoto(
      drawPhoto,
      ctx,
      loaded[0],
      heartCx - innerSize / 2 - 8,
      innerCy - 8,
      innerSize + 16,
      innerSize * 1.18
    );
    ctx.restore();
    drawHeart(ctx, heartCx, heartCy, heartSize);
    ctx.strokeStyle = '#C9A27A';
    ctx.lineWidth = 12;
    ctx.stroke();

    if (count > 1) {
      drawGrid(
        ctx,
        loaded.slice(1),
        drawPhoto,
        { x: 90, y: 860, w: canvasWidth - 180, h: 360 },
        Math.min(3, count - 1),
        16,
        10
      );
    }
    titleBlock(ctx, frame, canvasWidth / 2, canvasHeight - 110, '#2A2422');
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 58);
    return;
  }

  if (layout === 'pressed-flowers') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F7F1E4');
    titleBlock(ctx, frame, canvasWidth / 2, 100, '#3F6212');
    const petals = [
      [120, 180],
      [canvasWidth - 140, 200],
      [160, canvasHeight - 180],
      [canvasWidth - 150, canvasHeight - 160],
    ];
    petals.forEach(([x, y], i) => {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.35)' : 'rgba(167, 139, 250, 0.3)';
      ctx.beginPath();
      ctx.ellipse(x, y, 46, 22, i, 0, Math.PI * 2);
      ctx.fill();
    });
    drawGrid(ctx, loaded, drawPhoto, { x: 140, y: 180, w: canvasWidth - 280, h: canvasHeight - 340 }, cols, 24, 4);
    ctx.fillStyle = '#3F6212';
    ctx.font = 'bold 28px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('pressed & kept', canvasWidth / 2, canvasHeight - 70);
    return;
  }

  if (layout === 'calendar-page') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFFcf7');
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(0, 0, canvasWidth, 150);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 42px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.title.toUpperCase(), canvasWidth / 2, 70);
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(frame.subtitle, canvasWidth / 2, 112);
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    days.forEach((d, i) => {
      ctx.fillStyle = '#9F1239';
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(d, 140 + i * 140, 200);
    });
    drawGrid(ctx, loaded, drawPhoto, { x: 90, y: 240, w: canvasWidth - 180, h: canvasHeight - 360 }, cols, 20, 8);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 50, '#E11D48');
    return;
  }

  if (layout === 'cassette') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#1F1D1D');
    ctx.fillStyle = '#F5E6C8';
    ctx.beginPath();
    ctx.roundRect(70, 70, canvasWidth - 140, canvasHeight - 140, 36);
    ctx.fill();
    ctx.fillStyle = '#1F1D1D';
    ctx.beginPath();
    ctx.roundRect(140, 140, canvasWidth - 280, 220, 20);
    ctx.fill();
    ctx.fillStyle = '#F5E6C8';
    ctx.beginPath();
    ctx.arc(280, 250, 54, 0, Math.PI * 2);
    ctx.arc(canvasWidth - 280, 250, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1F1D1D';
    ctx.font = '800 28px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.title.toUpperCase(), canvasWidth / 2, 250);
    drawGrid(ctx, loaded, drawPhoto, { x: 160, y: 400, w: canvasWidth - 320, h: 430 }, cols, 16, 6);
    ctx.fillStyle = '#7C4A2D';
    ctx.font = 'bold 28px "Caveat", cursive';
    ctx.fillText(frame.subtitle, canvasWidth / 2, canvasHeight - 120);
    return;
  }

  if (layout === 'vinyl-sleeve') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#2A211C');
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.arc(canvasWidth / 2, 430, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8E8D8';
    ctx.beginPath();
    ctx.arc(canvasWidth / 2, 430, 70, 0, Math.PI * 2);
    ctx.fill();
    if (loaded[0]) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(canvasWidth / 2, 430, 62, 0, Math.PI * 2);
      ctx.clip();
      drawPhoto(ctx, loaded[0].img, canvasWidth / 2 - 62, 368, 124, 124, loaded[0].photo, 0, 'transparent', 0);
      ctx.restore();
    }
    titleBlock(ctx, frame, canvasWidth / 2, 760, '#F8E8D8');
    if (count > 1) {
      drawGrid(ctx, loaded.slice(1), drawPhoto, { x: 120, y: 860, w: canvasWidth - 240, h: 400 }, Math.min(3, count - 1), 16, 8);
    }
    return;
  }

  if (layout === 'boarding-pass') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#EEF4FF');
    ctx.fillStyle = '#1E3A5F';
    ctx.fillRect(50, 50, canvasWidth - 100, canvasHeight - 100);
    ctx.fillStyle = '#F8FBFF';
    ctx.fillRect(70, 70, canvasWidth - 140, canvasHeight - 140);
    ctx.fillStyle = '#1E3A5F';
    ctx.font = '800 26px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BOARDING PASS  ·  MEMORY AIR', 110, 130);
    drawGrid(ctx, loaded, drawPhoto, { x: 110, y: 170, w: 820, h: 680 }, cols, 16, 8);
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('FROM  today', 980, 240);
    ctx.fillText('TO    forever', 980, 290);
    ctx.font = 'italic 34px "Fraunces", Georgia, serif';
    ctx.fillText(frame.title, 980, 380);
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(frame.subtitle, 980, 430);
    dateLine(ctx, frame, 1120, 520, '#1E3A5F');
    return;
  }

  if (layout === 'yearbook') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F3EDE2');
    ctx.fillStyle = '#1F1D1D';
    ctx.fillRect(0, 0, 70, canvasHeight);
    titleBlock(ctx, frame, canvasWidth / 2 + 20, 110);
    drawGrid(ctx, loaded, drawPhoto, { x: 120, y: 180, w: canvasWidth - 200, h: canvasHeight - 320 }, cols, 22, 4);
    ctx.fillStyle = '#6B5B55';
    ctx.font = 'bold 26px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('signed in the margins of this year', canvasWidth / 2, canvasHeight - 60);
    return;
  }

  if (layout === 'magazine-cover') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#111111');
    if (loaded[0]) {
      drawPhoto(ctx, loaded[0].img, 0, 0, canvasWidth, canvasHeight, loaded[0].photo, 0, 'transparent', 0);
    }
    const fade = ctx.createLinearGradient(0, canvasHeight * 0.45, 0, canvasHeight);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 28px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('KEPT', 60, 80);
    ctx.font = 'italic 64px "Fraunces", Georgia, serif';
    ctx.fillText(frame.title, 60, canvasHeight - 160);
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(frame.subtitle, 60, canvasHeight - 110);
    if (count > 1) {
      loaded.slice(1, 4).forEach(({ photo, img }, idx) => {
        drawPhoto(ctx, img, canvasWidth - 210, 120 + idx * 150, 140, 130, photo, 8, '#FFFFFF', 3);
      });
    }
    return;
  }

  if (layout === 'memory-box') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#E8D3B8');
    ctx.fillStyle = '#C4A484';
    ctx.fillRect(70, 70, canvasWidth - 140, canvasHeight - 140);
    ctx.fillStyle = '#F8F1E7';
    ctx.fillRect(100, 120, canvasWidth - 200, canvasHeight - 220);
    titleBlock(ctx, frame, canvasWidth / 2, 180, '#7C4A2D');
    drawGrid(ctx, loaded, drawPhoto, { x: 150, y: 240, w: canvasWidth - 300, h: canvasHeight - 400 }, cols, 20, 8);
    ctx.fillStyle = '#7C4A2D';
    ctx.font = 'bold 28px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('open when you miss this day', canvasWidth / 2, canvasHeight - 90);
    return;
  }

  if (layout === 'stamp-sheet') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F7F3EA');
    titleBlock(ctx, frame, canvasWidth / 2, 100);
    const stampCols = count === 1 ? 1 : 2;
    const stampRows = Math.ceil(count / stampCols);
    const gap = 36;
    const cellW = (canvasWidth - 220 - gap * (stampCols - 1)) / stampCols;
    const cellH = (canvasHeight - 260 - gap * (stampRows - 1)) / stampRows;
    loaded.forEach(({ photo, img }, idx) => {
      const col = idx % stampCols;
      const row = Math.floor(idx / stampCols);
      const px = 110 + col * (cellW + gap);
      const py = 160 + row * (cellH + gap);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px, py, cellW, cellH);
      ctx.strokeStyle = '#1F1D1D';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 3;
      ctx.strokeRect(px, py, cellW, cellH);
      ctx.setLineDash([]);
      drawPhoto(ctx, img, px + 16, py + 16, cellW - 32, cellH - 56, photo, 2, '#E8D9CC', 1);
      ctx.fillStyle = '#9F1239';
      ctx.font = '700 16px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KEEP  FOREVER', px + cellW / 2, py + cellH - 16);
    });
    return;
  }

  if (layout === 'picnic-blanket') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F8D7DA');
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = 0; x < canvasWidth; x += 70) ctx.fillRect(x, 0, 35, canvasHeight);
    for (let y = 0; y < canvasHeight; y += 70) ctx.fillRect(0, y, canvasWidth, 35);
    titleBlock(ctx, frame, canvasWidth / 2, 90, '#9F1239');
    loaded.forEach(({ photo, img }, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const w = 380;
      const h = 300;
      const x = 140 + col * 460;
      const y = 160 + row * 360;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(((idx % 2 === 0 ? -4 : 5) * Math.PI) / 180);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      drawPhoto(ctx, img, -w / 2 + 14, -h / 2 + 14, w - 28, h - 70, photo, 4, '#E8D9CC', 1);
      ctx.restore();
    });
    return;
  }

  if (layout === 'window-pane') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#D9E4EE');
    ctx.fillStyle = '#8AA0B4';
    ctx.fillRect(70, 70, canvasWidth - 140, canvasHeight - 140);
    ctx.fillStyle = '#F4F7FA';
    ctx.fillRect(100, 100, canvasWidth - 200, canvasHeight - 200);
    ctx.strokeStyle = '#8AA0B4';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(canvasWidth / 2, 100);
    ctx.lineTo(canvasWidth / 2, canvasHeight - 100);
    ctx.moveTo(100, canvasHeight / 2);
    ctx.lineTo(canvasWidth - 100, canvasHeight / 2);
    ctx.stroke();
    drawGrid(ctx, loaded, drawPhoto, { x: 140, y: 160, w: canvasWidth - 280, h: canvasHeight - 320 }, cols, 28, 4);
    titleBlock(ctx, frame, canvasWidth / 2, canvasHeight - 70, '#334155');
    return;
  }

  if (layout === 'birthday-card') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FCE7F3');
    ctx.fillStyle = '#FFF7FB';
    ctx.beginPath();
    ctx.roundRect(80, 80, canvasWidth - 160, canvasHeight - 160, 28);
    ctx.fill();
    ctx.fillStyle = '#DB2777';
    ctx.font = 'italic 48px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('happy little day', canvasWidth / 2, 170);
    drawGrid(ctx, loaded, drawPhoto, { x: 140, y: 220, w: canvasWidth - 280, h: canvasHeight - 420 }, cols, 20, 12);
    ctx.fillStyle = '#9D174D';
    ctx.font = 'bold 32px "Caveat", cursive';
    ctx.fillText(frame.subtitle, canvasWidth / 2, canvasHeight - 120);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 80, '#DB2777');
    return;
  }

  if (layout === 'heart-collage') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFF1F2');
    titleBlock(ctx, frame, canvasWidth / 2, 100, '#9F1239');
    drawHeart(ctx, canvasWidth / 2, 200, 500);
    ctx.fillStyle = '#F9A8D4';
    ctx.fill();
    ctx.save();
    drawHeart(ctx, canvasWidth / 2, 230, 440);
    ctx.clip();
    if (count === 1) {
      drawShapedPhoto(drawPhoto, ctx, loaded[0], 180, 250, canvasWidth - 360, 820);
    } else {
      drawGrid(ctx, loaded, drawPhoto, { x: 200, y: 280, w: canvasWidth - 400, h: 760 }, cols, 14, 8);
    }
    ctx.restore();
    drawHeart(ctx, canvasWidth / 2, 200, 500);
    ctx.strokeStyle = '#BE185D';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#BE185D';
    ctx.font = 'bold 30px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText('kept close to the heart', canvasWidth / 2, canvasHeight - 70);
    return;
  }

  if (layout === 'museum-label') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F4F1EA');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(90, 90, canvasWidth - 180, canvasHeight - 360);
    if (loaded[0]) {
      drawPhoto(ctx, loaded[0].img, 120, 120, canvasWidth - 240, canvasHeight - 430, loaded[0].photo, 2, '#E8D9CC', 1);
    }
    ctx.fillStyle = '#1F1D1D';
    ctx.font = 'italic 36px "Fraunces", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(frame.title, 110, canvasHeight - 200);
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#6B5B55';
    ctx.fillText(frame.subtitle, 110, canvasHeight - 160);
    ctx.fillText('Private collection  ·  on-device archive', 110, canvasHeight - 120);
    if (count > 1) {
      loaded.slice(1, 4).forEach(({ photo, img }, idx) => {
        drawPhoto(ctx, img, 110 + idx * 160, canvasHeight - 100, 140, 70, photo, 4, '#E8D9CC', 1);
      });
    }
    return;
  }

  if (layout === 'matchbook') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F3E6D4');
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.roundRect(80, 80, canvasWidth - 160, canvasHeight - 160, 24);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(110, 200, canvasWidth - 220, canvasHeight - 320);
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '800 34px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.title.toUpperCase(), canvasWidth / 2, 150);
    drawGrid(ctx, loaded, drawPhoto, { x: 150, y: 240, w: canvasWidth - 300, h: canvasHeight - 420 }, cols, 16, 6);
    ctx.fillStyle = '#7F1D1D';
    ctx.font = 'bold 26px "Caveat", cursive';
    ctx.fillText('a tiny souvenir from a big day', canvasWidth / 2, canvasHeight - 90);
    return;
  }

  if (layout === 'photocard') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFF7FB');
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(70, 70, canvasWidth - 140, canvasHeight - 140, 36);
    ctx.fill();
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 10;
    ctx.stroke();
    if (loaded[0]) {
      drawPhoto(ctx, loaded[0].img, 110, 110, canvasWidth - 220, canvasHeight - 360, loaded[0].photo, 18, '#FBCFE8', 2);
    }
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 40px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || frame.title, canvasWidth / 2, canvasHeight - 170);
    ctx.font = '500 22px "Nunito Sans", sans-serif';
    ctx.fillStyle = '#6F6560';
    ctx.fillText(frame.title, canvasWidth / 2, canvasHeight - 128);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 92);
    return;
  }

  if (layout === 'oval-cameo') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    titleBlock(ctx, frame, canvasWidth / 2, 110, '#2A2422');
    const cx = canvasWidth / 2;
    const cy = loaded.length > 1 ? 560 : 620;
    const rx = loaded.length > 1 ? 300 : 340;
    const ry = loaded.length > 1 ? 360 : 430;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    drawShapedPhoto(drawPhoto, ctx, loaded[0], cx - rx - 20, cy - ry - 20, rx * 2 + 40, ry * 2 + 40);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#C9A27A';
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 22, ry + 22, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#E8D5BE';
    ctx.lineWidth = 6;
    ctx.stroke();
    extraPhotoRow(ctx, loaded, drawPhoto, canvasHeight - 280, canvasWidth, 150);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 70);
    return;
  }

  if (layout === 'circle-keep') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFF1F2');
    titleBlock(ctx, frame, canvasWidth / 2, 120, '#9F1239');
    const cx = canvasWidth / 2;
    const cy = 680;
    const r = 360;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    drawShapedPhoto(drawPhoto, ctx, loaded[0], cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 14;
    ctx.stroke();
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 80);
    return;
  }

  if (layout === 'instant-note') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(40,24,20,0.16)';
    ctx.shadowBlur = 24;
    ctx.fillRect(140, 90, canvasWidth - 280, canvasHeight - 220);
    ctx.shadowColor = 'transparent';
    if (loaded[0]) {
      const photoH = loaded.length > 1 ? canvasHeight - 680 : canvasHeight - 520;
      drawPhoto(ctx, loaded[0].img, 180, 130, canvasWidth - 360, photoH, loaded[0].photo, 4, '#E8D9CC', 1);
    }
    extraPhotoRow(ctx, loaded, drawPhoto, canvasHeight - 500, canvasWidth, 140);
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 42px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || frame.title, canvasWidth / 2, canvasHeight - 250);
    ctx.fillStyle = '#6F6560';
    ctx.font = '600 18px "Nunito Sans", sans-serif';
    ctx.fillText(frame.title, canvasWidth / 2, canvasHeight - 200);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 150);
    return;
  }

  if (layout === 'booth-grid') {
    fillPaper(ctx, canvasWidth, canvasHeight, frame.backgroundColor || '#FFF7FB');
    titleBlock(ctx, frame, canvasWidth / 2, 80);
    const shots = loaded.length > 0 ? loaded : [];
    const cells = Math.max(4, Math.min(4, Math.max(shots.length, 1)));
    const box = { x: 120, y: 150, w: canvasWidth - 240, h: canvasHeight - 280 };
    const gap = 22;
    const cellW = (box.w - gap) / 2;
    const cellH = (box.h - gap) / 2;
    for (let i = 0; i < 4; i++) {
      const item = shots[i % Math.max(shots.length, 1)];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = box.x + col * (cellW + gap);
      const py = box.y + row * (cellH + gap);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px - 10, py - 10, cellW + 20, cellH + 20);
      if (item) drawPhoto(ctx, item.img, px, py, cellW, cellH, item.photo, 8, '#E8D9CC', 1);
    }
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 50);
    return;
  }

  if (layout === 'washi-polaroid') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    ctx.save();
    ctx.translate(canvasWidth / 2, canvasHeight / 2 - 40);
    ctx.rotate((-2 * Math.PI) / 180);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-380, -500, 760, 980);
    if (loaded[0]) {
      drawPhoto(ctx, loaded[0].img, -340, -460, 680, 760, loaded[0].photo, 2, '#E8D9CC', 1);
    }
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 40px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || frame.title, 0, 400);
    ctx.restore();
    ctx.fillStyle = 'rgba(231, 200, 196, 0.9)';
    ctx.fillRect(canvasWidth / 2 - 90, 70, 180, 42);
    extraPhotoRow(ctx, loaded, drawPhoto, canvasHeight - 250, canvasWidth, 120);
    ctx.fillStyle = '#6F6560';
    ctx.font = '600 18px "Nunito Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.title, canvasWidth / 2, canvasHeight - 88);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 48);
    return;
  }

  if (layout === 'story-page') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    if (loaded.length <= 1 && loaded[0]) {
      drawPhoto(ctx, loaded[0].img, 48, 48, canvasWidth - 96, canvasHeight - 280, loaded[0].photo, 18, 'transparent', 0);
    } else {
      drawGrid(ctx, loaded, drawPhoto, { x: 48, y: 48, w: canvasWidth - 96, h: canvasHeight - 280 }, 2, 18, 8);
    }
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 48px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || frame.title, canvasWidth / 2, canvasHeight - 160);
    ctx.fillStyle = '#6F6560';
    ctx.font = '600 22px "Nunito Sans", sans-serif';
    ctx.fillText(frame.title, canvasWidth / 2, canvasHeight - 110);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 64);
    return;
  }

  if (layout === 'duo-split') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#F6F1EA');
    if (loaded.length <= 2) {
      const left = loaded[0];
      const right = loaded[1] || loaded[0];
      if (left) drawPhoto(ctx, left.img, 50, 50, canvasWidth / 2 - 70, canvasHeight - 180, left.photo, 16, '#E8D9CC', 1);
      if (right) drawPhoto(ctx, right.img, canvasWidth / 2 + 20, 50, canvasWidth / 2 - 70, canvasHeight - 180, right.photo, 16, '#E8D9CC', 1);
    } else {
      drawGrid(ctx, loaded, drawPhoto, { x: 50, y: 50, w: canvasWidth - 100, h: canvasHeight - 180 }, 2, 16, 8);
    }
    ctx.fillStyle = '#2A2422';
    ctx.font = '600 32px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || frame.title, canvasWidth / 2, canvasHeight - 88);
    ctx.fillStyle = '#6F6560';
    ctx.font = '600 16px "Nunito Sans", sans-serif';
    ctx.fillText(frame.title, canvasWidth / 2, canvasHeight - 56);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 24);
    return;
  }

  if (layout === 'ribbon-polaroid') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFF1F2');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(180, 160, canvasWidth - 360, canvasHeight - 280);
    if (loaded[0]) {
      drawPhoto(ctx, loaded[0].img, 220, 200, canvasWidth - 440, canvasHeight - 520, loaded[0].photo, 4, '#FBCFE8', 1);
    }
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(canvasWidth / 2 - 46, 130, 54, 28, -0.5, 0, Math.PI * 2);
    ctx.ellipse(canvasWidth / 2 + 46, 130, 54, 28, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(canvasWidth / 2, 138, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9F1239';
    ctx.font = 'bold 36px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || 'for keeps', canvasWidth / 2, canvasHeight - 180);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 130);
    return;
  }

  if (layout === 'heart-polaroid') {
    fillPaper(ctx, canvasWidth, canvasHeight, '#FFF7FB');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(150, 80, canvasWidth - 300, canvasHeight - 180);
    ctx.save();
    drawHeart(ctx, canvasWidth / 2, 180, 520);
    ctx.clip();
    drawShapedPhoto(drawPhoto, ctx, loaded[0], canvasWidth / 2 - 280, 170, 560, 640);
    ctx.restore();
    drawHeart(ctx, canvasWidth / 2, 180, 520);
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#9F1239';
    ctx.font = 'bold 38px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(frame.subtitle || frame.title, canvasWidth / 2, canvasHeight - 160);
    dateLine(ctx, frame, canvasWidth / 2, canvasHeight - 110);
    return;
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  words.forEach((word) => {
    const test = `${line}${word} `;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, x, yy);
      line = `${word} `;
      yy += lineHeight;
    } else {
      line = test;
    }
  });
  ctx.fillText(line, x, yy);
}
