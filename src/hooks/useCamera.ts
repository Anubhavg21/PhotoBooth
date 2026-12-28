import { useState, useRef, useCallback, useEffect } from 'react';

const CAMERA_FACING_STORAGE_KEY = 'click_keep_camera_facing_v1';

function getStoredFacingMode(): 'user' | 'environment' {
  if (typeof window === 'undefined') return 'user';
  try {
    const saved = localStorage.getItem(CAMERA_FACING_STORAGE_KEY);
    if (saved === 'user' || saved === 'environment') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'user';
}

function saveFacingMode(mode: 'user' | 'environment'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CAMERA_FACING_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export interface CameraState {
  isActive: boolean;
  isLoading: boolean;
  error: string | null;
  facingMode: 'user' | 'environment';
  hasMultipleCameras: boolean;
  captureWidth: number;
  captureHeight: number;
}

const RESOLUTION_LADDER: Array<{ width: number; height: number }> = [
  { width: 2560, height: 1920 },
  { width: 1920, height: 1440 },
  { width: 1280, height: 960 },
  { width: 640, height: 480 },
];

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const facingModeRef = useRef<'user' | 'environment'>(getStoredFacingMode());

  const [state, setState] = useState<CameraState>({
    isActive: false,
    isLoading: false,
    error: null,
    facingMode: facingModeRef.current,
    hasMultipleCameras: false,
    captureWidth: 0,
    captureHeight: 0,
  });

  const checkDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === 'videoinput');
      setState((prev) => ({ ...prev, hasMultipleCameras: videoDevices.length > 1 }));
    } catch {
      // Ignore device enum error
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setState((prev) => ({ ...prev, isActive: false, isLoading: false, captureWidth: 0, captureHeight: 0 }));
  }, []);

  const startCamera = useCallback(
    async (preferredFacing?: 'user' | 'environment', useExact: boolean = false) => {
      const targetFacing = preferredFacing || facingModeRef.current;

      if (
        typeof window !== 'undefined' &&
        !window.isSecureContext &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: 'Camera needs a secure connection. You can still upload photos.',
        }));
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: 'This browser cannot open the camera. You can still upload photos.',
        }));
        return;
      }

      stopCamera();
      facingModeRef.current = targetFacing;
      setState((prev) => ({
        ...prev,
        isLoading: true,
        error: null,
        facingMode: targetFacing,
      }));

      const requestStream = async (exact: boolean, width: number, height: number): Promise<MediaStream> => {
        const constraints: MediaStreamConstraints = {
          video: {
            facingMode: exact ? { exact: targetFacing } : { ideal: targetFacing },
            width: { ideal: width },
            height: { ideal: height },
            frameRate: { ideal: 30 },
          },
          audio: false,
        };
        return navigator.mediaDevices.getUserMedia(constraints);
      };

      const openBestStream = async (exact: boolean): Promise<MediaStream> => {
        let lastError: unknown = null;
        for (const res of RESOLUTION_LADDER) {
          try {
            return await requestStream(exact, res.width, res.height);
          } catch (err) {
            lastError = err;
            const name = (err as Error).name;
            if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'NotReadableError') {
              throw err;
            }
          }
        }
        throw lastError;
      };

      try {
        let stream: MediaStream;
        try {
          stream = await openBestStream(useExact);
        } catch (firstErr: unknown) {
          const e = firstErr as Error;
          if (useExact && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
            stream = await openBestStream(false);
          } else {
            throw firstErr;
          }
        }

        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        const settings = videoTrack?.getSettings?.();
        const actualFacing: 'user' | 'environment' =
          settings?.facingMode === 'environment'
            ? 'environment'
            : settings?.facingMode === 'user'
              ? 'user'
              : targetFacing;

        facingModeRef.current = actualFacing;
        saveFacingMode(actualFacing);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const captureWidth = settings?.width || videoRef.current?.videoWidth || 0;
        const captureHeight = settings?.height || videoRef.current?.videoHeight || 0;

        setState((prev) => ({
          ...prev,
          isActive: true,
          isLoading: false,
          error: null,
          facingMode: actualFacing,
          captureWidth,
          captureHeight,
        }));

        await checkDevices();
      } catch (err: unknown) {
        const errorObj = err as Error;
        let message = 'Unable to open the camera. Allow camera access, or upload photos.';
        if (errorObj.name === 'NotAllowedError' || errorObj.name === 'PermissionDeniedError') {
          message = 'Camera permission was denied. Allow camera access, or upload photos.';
        } else if (errorObj.name === 'NotFoundError' || errorObj.name === 'DevicesNotFoundError') {
          message = 'No camera was found on this device. Upload photos from your gallery.';
        } else if (errorObj.name === 'NotReadableError' || errorObj.name === 'TrackStartError') {
          message = 'The camera is being used by another app. Close it, then try again or upload photos.';
        } else if (errorObj.name === 'OverconstrainedError') {
          message = 'Could not switch to that camera. Try again, or upload photos.';
        }

        setState((prev) => ({
          ...prev,
          isActive: false,
          isLoading: false,
          error: message,
        }));
      }
    },
    [checkDevices, stopCamera]
  );

  const switchCamera = useCallback(async () => {
    const nextFacing = facingModeRef.current === 'user' ? 'environment' : 'user';
    await startCamera(nextFacing, true);
  }, [startCamera]);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || !state.isActive) return null;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 960;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (facingModeRef.current === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.98);
  }, [state.isActive]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    state,
    startCamera,
    stopCamera,
    switchCamera,
    captureFrame,
  };
}
