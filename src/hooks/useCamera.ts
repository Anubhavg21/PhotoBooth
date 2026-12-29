import { useState, useRef, useCallback, useEffect } from 'react';

const CAMERA_FACING_STORAGE_KEY = 'click_keep_camera_facing_v1';
const DIGITAL_ZOOM_MAX = 3;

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

type ZoomCapability = { min: number; max: number; step?: number };

function readZoomCapability(track: MediaStreamTrack | undefined): ZoomCapability | null {
  if (!track?.getCapabilities) return null;
  try {
    const caps = track.getCapabilities() as MediaTrackCapabilities & { zoom?: ZoomCapability };
    const zoom = caps.zoom;
    if (!zoom || typeof zoom.min !== 'number' || typeof zoom.max !== 'number') return null;
    if (zoom.max <= zoom.min) return null;
    return zoom;
  } catch {
    return null;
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
  zoom: number;
  zoomMin: number;
  zoomMax: number;
  zoomStep: number;
  hardwareZoom: boolean;
  zoomAvailable: boolean;
}

const RESOLUTION_LADDER: Array<{ width: number; height: number }> = [
  { width: 2560, height: 1920 },
  { width: 1920, height: 1440 },
  { width: 1280, height: 960 },
  { width: 640, height: 480 },
];

const IDLE_ZOOM = {
  zoom: 1,
  zoomMin: 1,
  zoomMax: 1,
  zoomStep: 0.1,
  hardwareZoom: false,
  zoomAvailable: false,
};

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const facingModeRef = useRef<'user' | 'environment'>(getStoredFacingMode());
  const hardwareZoomRef = useRef(false);
  const zoomRef = useRef(1);

  const [state, setState] = useState<CameraState>({
    isActive: false,
    isLoading: false,
    error: null,
    facingMode: facingModeRef.current,
    hasMultipleCameras: false,
    captureWidth: 0,
    captureHeight: 0,
    ...IDLE_ZOOM,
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
    hardwareZoomRef.current = false;
    zoomRef.current = 1;
    setState((prev) => ({
      ...prev,
      isActive: false,
      isLoading: false,
      captureWidth: 0,
      captureHeight: 0,
      ...IDLE_ZOOM,
    }));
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
        const settings = videoTrack?.getSettings?.() as MediaTrackSettings & { zoom?: number };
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
        const zoomCap = readZoomCapability(videoTrack);
        const hardwareZoom = Boolean(zoomCap);
        hardwareZoomRef.current = hardwareZoom;
        const zoomMin = hardwareZoom ? zoomCap!.min : 1;
        const zoomMax = hardwareZoom ? zoomCap!.max : DIGITAL_ZOOM_MAX;
        const zoomStep = hardwareZoom ? zoomCap!.step || 0.1 : 0.1;
        const startZoom = hardwareZoom
          ? Math.min(zoomMax, Math.max(zoomMin, settings?.zoom ?? zoomMin))
          : 1;
        zoomRef.current = startZoom;

        setState((prev) => ({
          ...prev,
          isActive: true,
          isLoading: false,
          error: null,
          facingMode: actualFacing,
          captureWidth,
          captureHeight,
          zoom: startZoom,
          zoomMin,
          zoomMax,
          zoomStep,
          hardwareZoom,
          zoomAvailable: true,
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

        hardwareZoomRef.current = false;
        zoomRef.current = 1;
        setState((prev) => ({
          ...prev,
          isActive: false,
          isLoading: false,
          error: message,
          ...IDLE_ZOOM,
        }));
      }
    },
    [checkDevices, stopCamera]
  );

  const switchCamera = useCallback(async () => {
    const nextFacing = facingModeRef.current === 'user' ? 'environment' : 'user';
    await startCamera(nextFacing, true);
  }, [startCamera]);

  const setZoom = useCallback(async (nextZoom: number) => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;

    if (hardwareZoomRef.current) {
      const zoomCap = readZoomCapability(track);
      if (!zoomCap) return;
      const clamped = Math.min(zoomCap.max, Math.max(zoomCap.min, nextZoom));
      try {
        await track.applyConstraints({
          advanced: [{ zoom: clamped } as MediaTrackConstraintSet],
        });
        zoomRef.current = clamped;
        setState((prev) => ({ ...prev, zoom: clamped }));
      } catch {
        hardwareZoomRef.current = false;
        const digital = Math.min(DIGITAL_ZOOM_MAX, Math.max(1, nextZoom > 1 ? nextZoom : 1));
        zoomRef.current = digital;
        setState((prev) => ({
          ...prev,
          hardwareZoom: false,
          zoomAvailable: true,
          zoomMin: 1,
          zoomMax: DIGITAL_ZOOM_MAX,
          zoomStep: 0.1,
          zoom: digital,
        }));
      }
      return;
    }

    const digital = Math.min(DIGITAL_ZOOM_MAX, Math.max(1, nextZoom));
    zoomRef.current = digital;
    setState((prev) => ({ ...prev, zoom: digital }));
  }, []);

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

    const digitalZoom = hardwareZoomRef.current ? 1 : Math.max(1, zoomRef.current);
    const srcW = width / digitalZoom;
    const srcH = height / digitalZoom;
    const srcX = (width - srcW) / 2;
    const srcY = (height - srcH) / 2;

    if (facingModeRef.current === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, srcX, srcY, srcW, srcH, 0, 0, width, height);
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
    setZoom,
  };
}
