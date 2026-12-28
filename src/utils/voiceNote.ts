import { VOICE_NOTE_MAX_MS } from './keeps';

export function canRecordVoice(): boolean {
  return Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  return types.find((type) => MediaRecorder.isTypeSupported(type));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export interface VoiceRecording {
  stop: () => void;
  finished: Promise<{ dataUrl: string; mime: string }>;
}

export async function startVoiceRecording(): Promise<VoiceRecording> {
  if (!canRecordVoice()) {
    throw new Error('This browser cannot keep a voice note.');
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    const message = error instanceof Error ? error.message : '';
    if (
      name === 'NotAllowedError' ||
      name === 'PermissionDeniedError' ||
      /denied|permission/i.test(message)
    ) {
      throw new Error('The microphone is denied. The page is still here.');
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      throw new Error('No microphone was found. The page is still here.');
    }
    throw new Error('The microphone is unavailable. The page is still here.');
  }

  const mimeType = pickMimeType();
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const finished = new Promise<{ dataUrl: string; mime: string }>((resolve, reject) => {
    recorder.onerror = () => {
      stream.getTracks().forEach((track) => track.stop());
      reject(new Error('Could not keep that voice note.'));
    };
    recorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      try {
        const mime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });
        if (blob.size === 0) {
          reject(new Error('That voice note was empty.'));
          return;
        }
        const dataUrl = await blobToDataUrl(blob);
        resolve({ dataUrl, mime });
      } catch (error) {
        reject(error instanceof Error ? error : new Error('Could not keep that voice note.'));
      }
    };
  });

  recorder.start();
  const timer = window.setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
  }, VOICE_NOTE_MAX_MS);

  return {
    stop: () => {
      window.clearTimeout(timer);
      if (recorder.state === 'recording') recorder.stop();
    },
    finished,
  };
}
