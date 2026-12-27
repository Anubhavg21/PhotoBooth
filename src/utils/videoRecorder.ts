export interface RecordedLoop {
  blob: Blob;
  url: string;
  extension: 'webm' | 'mp4';
}

/**
 * Records a live HTMLCanvasElement (such as our Three.js WebGL stage)
 * for `durationMs` milliseconds using MediaRecorder, 100% on-device.
 */
export function recordCanvasLoop(
  canvas: HTMLCanvasElement,
  durationMs: number = 4000,
  onProgress?: (pct: number) => void
): Promise<RecordedLoop> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      reject(new Error('3D video recording is not supported on this browser.'));
      return;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const extension: 'webm' | 'mp4' = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : { videoBitsPerSecond: 4_500_000 }
    );

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onerror = () => {
      reject(new Error('Failed to record 3D loop.'));
    };

    const startTime = Date.now();
    const progressTimer = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(99, Math.round((elapsed / durationMs) * 100));
      onProgress?.(pct);
    }, 100);

    recorder.onstop = () => {
      window.clearInterval(progressTimer);
      onProgress?.(100);
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      resolve({ blob, url, extension });
    };

    recorder.start(150);
    window.setTimeout(() => {
      if (recorder.state === 'recording') {
        recorder.stop();
      }
    }, durationMs);
  });
}
