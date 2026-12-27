import { CapturedPhoto } from '../types';
import { RecordedLoop } from './videoRecorder';
import { filmDateStamp } from './memoryTitle';

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number = 1
) {
  const imgRatio = img.width / img.height;
  const targetRatio = w / h;
  let rw = w;
  let rh = h;
  if (imgRatio > targetRatio) {
    rw = h * imgRatio;
  } else {
    rh = w / imgRatio;
  }
  rw *= zoom;
  rh *= zoom;
  const ox = x - (rw - w) / 2;
  const oy = y - (rh - h) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.clip();
  ctx.drawImage(img, ox, oy, rw, rh);
  ctx.restore();
}

/**
 * Generates a Life4Cut-inspired "Living 4-Cut Video Strip" where all shots
 * play their pre-shutter candid motion simultaneously in a looping video.
 */
export async function exportLivingStripVideo(
  photos: CapturedPhoto[],
  title: string,
  onProgress?: (pct: number) => void
): Promise<RecordedLoop> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }

  const activePhotos = photos.slice(0, 4);
  const loadedSets: HTMLImageElement[][] = await Promise.all(
    activePhotos.map(async (p) => {
      const urls =
        p.motionFrames && p.motionFrames.length > 1
          ? p.motionFrames
          : [p.filteredDataUrl || p.originalDataUrl];
      return Promise.all(urls.map(loadImg));
    })
  );

  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = activePhotos.length === 1 ? 720 : 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  if (typeof canvas.captureStream !== 'function') {
    throw new Error('captureStream is not supported in this browser.');
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const extension: 'webm' | 'mp4' = mimeType.includes('mp4') ? 'mp4' : 'webm';

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(
    stream,
    mimeType ? { mimeType, videoBitsPerSecond: 3_500_000 } : undefined
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const durationMs = 3600;
  const start = performance.now();
  const dateStr = filmDateStamp();

  return new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Failed to record Living Strip.'));
    recorder.onstop = () => {
      onProgress?.(100);
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      resolve({ blob, url, extension });
    };

    recorder.start(150);

    const drawFrame = () => {
      const elapsed = performance.now() - start;
      const pct = Math.min(99, Math.round((elapsed / durationMs) * 100));
      onProgress?.(pct);

      // Dark spatial strip frame
      ctx.fillStyle = '#111115';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const padX = 36;
      const topPad = 42;
      const bottomPad = 120;
      const gap = 18;
      const slotW = canvas.width - padX * 2;
      const slotH =
        (canvas.height - topPad - bottomPad - gap * (activePhotos.length - 1)) /
        activePhotos.length;

      const loopPhase = (elapsed % 1200) / 1200; // 1.2s candid loop

      loadedSets.forEach((imgs, idx) => {
        const y = topPad + idx * (slotH + gap);
        const frameIdx = Math.min(
          imgs.length - 1,
          Math.floor(loopPhase * imgs.length)
        );
        const zoom = imgs.length === 1 ? 1 + 0.05 * Math.sin(loopPhase * Math.PI) : 1;
        drawCover(ctx, imgs[frameIdx], padX, y, slotW, slotH, zoom);
      });

      // Footer
      ctx.fillStyle = '#FAFAFA';
      ctx.font = '700 26px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title.trim() || 'CLICK & KEEP', canvas.width / 2, canvas.height - 62);

      ctx.fillStyle = '#22D3EE';
      ctx.font = 'bold 20px "VT323", monospace';
      ctx.fillText(`${dateStr} · LIVING STRIP`, canvas.width / 2, canvas.height - 28);

      if (elapsed < durationMs) {
        requestAnimationFrame(drawFrame);
      } else if (recorder.state === 'recording') {
        recorder.stop();
      }
    };

    requestAnimationFrame(drawFrame);
  });
}
