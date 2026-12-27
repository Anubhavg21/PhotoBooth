import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, SwitchCamera, Play, RotateCcw, Upload, Sparkles, Trash2, AlertCircle, Pause, Video, Layers } from 'lucide-react';
import { ShotCount, CountdownDuration, CapturedPhoto, BrandingConfig } from '../types';
import { useCamera } from '../hooks/useCamera';
import { playCountdownBeep, playCameraShutterSound } from '../utils/audio';
import { SpatialStage3D, SpatialMode, SpatialShader } from './SpatialStage3D';
import { recordCanvasLoop } from '../utils/videoRecorder';
import { triggerBlobDownload } from '../utils/downloadHelper';

interface CameraCaptureProps {
  onSessionComplete: (photos: CapturedPhoto[]) => void;
  onProceedToEdit?: (photos: CapturedPhoto[]) => void;
  onUseSamplePhotos: (count: ShotCount) => void;
  initialShotCount?: ShotCount;
  branding?: BrandingConfig;
  preferredFilter?: string;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const CameraCapture: React.FC<CameraCaptureProps> = ({
  onSessionComplete,
  onProceedToEdit,
  onUseSamplePhotos,
  initialShotCount = 4,
  branding,
  preferredFilter = 'original',
}) => {
  // Settings
  const [shotCount, setShotCount] = useState<ShotCount>(initialShotCount);
  const [countdownDuration, setCountdownDuration] = useState<CountdownDuration>(3);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [activeBoothFilter, setActiveBoothFilter] = useState<string>(preferredFilter || 'soft-milk');
  const [ringLight, setRingLight] = useState<boolean>(false);
  const [spatialMode, setSpatialMode] = useState<SpatialMode>('orbit');
  const [spatialShader, setSpatialShader] = useState<SpatialShader>('holo');
  const [doubleExposure, setDoubleExposure] = useState<boolean>(false);
  const [isRecordingClip, setIsRecordingClip] = useState<boolean>(false);
  const [clipProgress, setClipProgress] = useState<number>(0);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionBufferRef = useRef<string[]>([]);
  const doubleExposureRef = useRef<boolean>(false);
  doubleExposureRef.current = doubleExposure;

  // Capture State
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const [isFlashing, setIsFlashing] = useState(false);
  const [isAutoSequence, setIsAutoSequence] = useState(false);
  const [betweenShotsPrompt, setBetweenShotsPrompt] = useState<string | null>(null);

  // Live refs to prevent stale closures during multi-step async sequences
  const photosRef = useRef<CapturedPhoto[]>([]);
  const shotCountRef = useRef<ShotCount>(initialShotCount);
  const countdownDurationRef = useRef<CountdownDuration>(3);
  const isAutoSequenceRef = useRef<boolean>(false);
  const isSingleCapturingRef = useRef<boolean>(false);
  const preferredFilterRef = useRef(preferredFilter);

  // Hook for camera
  const { videoRef, state: cameraState, startCamera, stopCamera, switchCamera, captureFrame } = useCamera();

  // File upload input ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Keep refs in sync
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    shotCountRef.current = shotCount;
  }, [shotCount]);

  useEffect(() => {
    countdownDurationRef.current = countdownDuration;
  }, [countdownDuration]);

  useEffect(() => {
    preferredFilterRef.current = activeBoothFilter || 'original';
  }, [activeBoothFilter]);

  // Start camera on mount & clean up
  useEffect(() => {
    startCamera('user');
    return () => {
      stopCamera();
      isAutoSequenceRef.current = false;
      isSingleCapturingRef.current = false;
    };
  }, [startCamera, stopCamera]);

  // Ring buffer of ~1.2s pre-shutter candid motion frames
  useEffect(() => {
    if (!cameraState.isActive) return;
    const offscreen = document.createElement('canvas');
    offscreen.width = 320;
    offscreen.height = 240;
    const ctx = offscreen.getContext('2d');

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || !ctx || video.readyState < 2) return;
      ctx.save();
      if (cameraState.facingMode === 'user') {
        ctx.translate(offscreen.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
      ctx.restore();
      const frameUrl = offscreen.toDataURL('image/jpeg', 0.65);
      const next = [...motionBufferRef.current, frameUrl];
      if (next.length > 10) next.shift();
      motionBufferRef.current = next;
    }, 120);

    return () => window.clearInterval(timer);
  }, [cameraState.isActive, cameraState.facingMode]);

  // Execute snapshot
  const takeSnapshot = useCallback(() => {
    playCameraShutterSound();
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 450);

    const frame = captureFrame();
    if (!frame) return null;

    const motionSnap = [...motionBufferRef.current, frame];
    const ghostSource =
      doubleExposureRef.current && photosRef.current.length > 0
        ? photosRef.current[photosRef.current.length - 1].originalDataUrl
        : null;

    const newPhoto: CapturedPhoto = {
      id: `photo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      originalDataUrl: frame,
      filterId: preferredFilterRef.current || 'original',
      filterIntensity: 80,
      timestamp: Date.now(),
      motionFrames: motionSnap,
    };

    // If Double Exposure is active, blend the ghost frame into originalDataUrl asynchronously
    if (ghostSource) {
      const imgA = new Image();
      const imgB = new Image();
      imgA.onload = () => {
        imgB.onload = () => {
          const c = document.createElement('canvas');
          c.width = imgB.width;
          c.height = imgB.height;
          const cctx = c.getContext('2d');
          if (!cctx) return;
          cctx.drawImage(imgB, 0, 0);
          cctx.globalAlpha = 0.48;
          cctx.globalCompositeOperation = 'screen';
          cctx.drawImage(imgA, 0, 0, c.width, c.height);
          const blended = c.toDataURL('image/jpeg', 0.92);
          setPhotos((prev) =>
            prev.map((p) => (p.id === newPhoto.id ? { ...p, originalDataUrl: blended } : p))
          );
        };
        imgB.src = frame;
      };
      imgA.src = ghostSource;
    }

    return newPhoto;
  }, [captureFrame]);

  const handleRecord6sClip = async () => {
    const canvas = stageCanvasRef.current;
    if (!canvas || isRecordingClip || !cameraState.isActive) return;
    setIsRecordingClip(true);
    setClipProgress(0);
    try {
      const clip = await recordCanvasLoop(canvas, 6000, (pct) => setClipProgress(pct));
      triggerBlobDownload(clip.blob, `spatial-cam-${Date.now()}.${clip.extension}`);
    } catch (e) {
      console.error('Camcorder clip error', e);
    } finally {
      setIsRecordingClip(false);
      setClipProgress(0);
    }
  };

  // --------------------------------------------------------------------------
  // BULLETPROOF AUTO MULTI-SHOT SEQUENCE
  // User clicks ONCE -> automatically captures 4 shots with 3s pose pause
  // --------------------------------------------------------------------------
  const startAutoMultiShotSequence = async () => {
    if (isAutoSequenceRef.current || isSingleCapturingRef.current || !cameraState.isActive) return;

    isAutoSequenceRef.current = true;
    setIsAutoSequence(true);

    const targetCount = 4; // Always 4 shots in hands-free auto mode

    while (isAutoSequenceRef.current && photosRef.current.length < targetCount) {
      const currentCount = photosRef.current.length;

      // 1. Pause between shots (3 seconds) so the user can change poses!
      if (currentCount > 0) {
        const posePrompts = [
          'tiny peace sign ✌️',
          'be unserious for a sec 😜',
          'soft little smile 🫶',
          'main character moment ✨',
          'strike a classic look 📸',
        ];
        const promptText = posePrompts[(currentCount - 1) % posePrompts.length];

        for (let p = 3; p > 0; p--) {
          if (!isAutoSequenceRef.current) return;
          setBetweenShotsPrompt(`Photo ${currentCount} saved! Next shot in ${p}s — ${promptText}`);
          await delay(1000);
        }
        setBetweenShotsPrompt(null);
      }

      if (!isAutoSequenceRef.current) return;

      // 2. Countdown before capturing this shot (3, 2, 1)
      setIsCountingDown(true);
      for (let c = countdownDurationRef.current; c > 0; c--) {
        if (!isAutoSequenceRef.current) {
          setIsCountingDown(false);
          return;
        }
        setCountdownValue(c);
        playCountdownBeep(c === 1);
        await delay(1000);
      }

      if (!isAutoSequenceRef.current) {
        setIsCountingDown(false);
        return;
      }

      setIsCountingDown(false);

      // 3. Capture Photo & Flash
      const photo = takeSnapshot();
      if (photo) {
        const nextPhotos = [...photosRef.current, photo];
        photosRef.current = nextPhotos;
        setPhotos(nextPhotos);
      }

      // Brief delay after flash
      await delay(800);
    }

    // 4. Once all 4 photos are captured, automatically proceed to Auto Memories!
    if (isAutoSequenceRef.current && photosRef.current.length >= targetCount) {
      isAutoSequenceRef.current = false;
      setIsAutoSequence(false);
      setBetweenShotsPrompt('All photos captured! Generating ready-made memories... ✨');
      await delay(1000);
      onSessionComplete(photosRef.current);
    }
  };

  // Stop / Pause auto sequence
  const stopAutoMultiShotSequence = () => {
    isAutoSequenceRef.current = false;
    setIsAutoSequence(false);
    setIsCountingDown(false);
    setBetweenShotsPrompt(null);
  };

  // --------------------------------------------------------------------------
  // MANUAL SNAP CAPTURE (Dynamic & User-Driven: 1 photo, or more as desired)
  // --------------------------------------------------------------------------
  const snapSinglePhoto = async () => {
    if (isCountingDown || isAutoSequenceRef.current || isSingleCapturingRef.current || !cameraState.isActive) return;
    if (photosRef.current.length >= 6) return;

    isSingleCapturingRef.current = true;
    setBetweenShotsPrompt(null);
    setIsCountingDown(true);

    for (let c = countdownDurationRef.current; c > 0; c--) {
      setCountdownValue(c);
      playCountdownBeep(c === 1);
      await delay(1000);
    }

    setIsCountingDown(false);
    const photo = takeSnapshot();
    if (photo) {
      const nextPhotos = [...photosRef.current, photo];
      photosRef.current = nextPhotos;
      setPhotos(nextPhotos);

      // If user specifically picked "1 Shot" mode in the selector, auto-proceed
      if (shotCountRef.current === 1) {
        await delay(600);
        onSessionComplete(nextPhotos);
      }
    }

    isSingleCapturingRef.current = false;
  };

  // Delete specific photo
  const deletePhoto = (id: string) => {
    const nextPhotos = photosRef.current.filter((p) => p.id !== id);
    photosRef.current = nextPhotos;
    setPhotos(nextPhotos);
  };

  // Retake all photos
  const retakeAll = () => {
    stopAutoMultiShotSequence();
    photosRef.current = [];
    setPhotos([]);
  };

  // Handle local file upload fallback
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = 6 - photos.length;
    const filesToRead = Array.from(files).slice(0, remainingSlots);

    filesToRead.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          const newPhoto: CapturedPhoto = {
            id: `upload_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            originalDataUrl: result,
            filterId: preferredFilterRef.current || 'original',
            filterIntensity: 80,
            timestamp: Date.now(),
          };
          const nextPhotos = [...photosRef.current, newPhoto];
          photosRef.current = nextPhotos;
          setPhotos(nextPhotos);
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const friendName = branding?.showRecipientName && branding.recipientName ? branding.recipientName : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6 flex flex-col gap-4 text-[#FAFAFA]">
      {/* Top Header / Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-white font-display">
              3D Spatial Camera
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
              LIVE WEBGL
            </span>
          </div>
          <p className="text-xs text-zinc-400 font-medium mt-0.5">
            {photos.length === 0
              ? 'Drag to tilt the 3D stage, pick a shader, and snap 1 or 4 shots.'
              : `${photos.length} shot${photos.length > 1 ? 's' : ''} captured • ready for 3D Studio`}
          </p>
        </div>

        {/* Timer & Shot controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10">
            <span className="text-[11px] font-bold text-zinc-400 px-2">Timer:</span>
            {([1, 3, 5] as CountdownDuration[]).map((sec) => (
              <button
                key={sec}
                disabled={isAutoSequence || isCountingDown}
                onClick={() => setCountdownDuration(sec)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  countdownDuration === sec
                    ? 'bg-cyan-300 text-[#09090B]'
                    : 'text-zinc-400 hover:text-white disabled:opacity-40'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3D Camera Live View Box */}
      <div
        className={`relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[540px] bg-[#0B0B10] rounded-3xl overflow-hidden border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.75)] flex items-center justify-center transition-all ${
          ringLight ? 'ring-8 ring-cyan-200/70 shadow-[0_0_65px_rgba(34,211,238,0.45)]' : ''
        }`}
      >
        {/* Hidden underlying video element driving VideoTexture & captureFrame */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute w-px h-px opacity-0 pointer-events-none"
        />

        {/* Real-time 3D WebGL Viewfinder */}
        {cameraState.isActive && (
          <SpatialStage3D
            videoElement={videoRef.current}
            videoActive={cameraState.isActive}
            ghostUrl={
              doubleExposure && photos.length > 0
                ? photos[photos.length - 1].originalDataUrl
                : null
            }
            mode={spatialMode}
            shader={spatialShader}
            mirrored={cameraState.facingMode === 'user'}
            autoSpin={spatialMode === 'cube'}
            interactive={true}
            className="w-full h-full"
            onCanvasReady={(c) => {
              stageCanvasRef.current = c;
            }}
          />
        )}

        {/* Soft Ring-Light Glow Overlay */}
        {ringLight && (
          <div
            className="absolute inset-0 pointer-events-none z-20"
            style={{
              boxShadow: 'inset 0 0 70px 22px rgba(224, 242, 254, 0.35)',
            }}
          />
        )}

        {/* Flash Overlay */}
        {isFlashing && (
          <div className="absolute inset-0 bg-white z-40 animate-flash pointer-events-none" />
        )}

        {/* Between Shots Pose Prompt Overlay */}
        {betweenShotsPrompt && (
          <div className="absolute top-6 inset-x-6 z-30 flex items-center justify-between bg-cyan-300 text-[#09090B] px-4 py-2.5 rounded-2xl shadow-lg animate-bounce">
            <span className="text-xs sm:text-sm font-black font-display">
              {betweenShotsPrompt}
            </span>
            <button
              onClick={stopAutoMultiShotSequence}
              className="text-xs font-extrabold text-white bg-[#09090B] px-2.5 py-1 rounded-lg"
            >
              Pause
            </button>
          </div>
        )}

        {/* Countdown Overlay */}
        {isCountingDown && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xs">
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-cyan-300/20 border-2 border-cyan-300 shadow-[0_0_50px_rgba(34,211,238,0.5)] flex items-center justify-center animate-pulse">
              <span className="text-5xl sm:text-7xl font-black font-display text-cyan-300">
                {countdownValue}
              </span>
            </div>
            <p className="mt-4 text-white font-extrabold text-lg sm:text-xl font-display tracking-wide">
              {countdownValue === 1 ? 'Hold still ✨' : 'Get Ready'}
            </p>
          </div>
        )}

        {/* Camera Permission / Error Fallback UI */}
        {!cameraState.isActive && (
          <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center bg-[#09090B] text-white">
            {cameraState.isLoading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full border-4 border-white/20 border-t-cyan-300 animate-spin" />
                <p className="font-bold text-sm text-zinc-300">Initializing 3D camera...</p>
              </div>
            ) : (
              <div className="max-w-md flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center">
                  <AlertCircle className="w-7 h-7 text-cyan-300" />
                </div>
                <h3 className="text-lg font-extrabold font-display">Camera Offline or Restricted</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {cameraState.error ||
                    'Grant camera permissions in your browser, or upload photos from your device to build a 3D memory.'}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => startCamera()}
                    className="px-4 py-2 bg-white text-[#09090B] font-bold text-xs rounded-xl active:scale-95 transition-all"
                  >
                    Retry Camera
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 glass-pill text-white font-bold text-xs rounded-xl active:scale-95 transition-all"
                  >
                    Upload Photos
                  </button>
                  <button
                    onClick={() => onUseSamplePhotos(shotCount)}
                    className="px-4 py-2 bg-cyan-300 text-[#09090B] font-bold text-xs rounded-xl active:scale-95 transition-all"
                  >
                    Try 3D Demo
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Camera Overlays & 3D Mode Switchers */}
        {cameraState.isActive && (
          <>
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-black/60 backdrop-blur-sm border border-white/10 text-white px-2.5 py-1 rounded-full text-[11px] font-mono font-bold">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>3D LIVE</span>
            </div>

            <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
              <button
                onClick={() => setDoubleExposure((v) => !v)}
                title="Double Exposure: ghost previous shot over live camera"
                className={`px-3 h-10 rounded-full border text-xs font-extrabold flex items-center gap-1.5 active:scale-90 transition-all cursor-pointer ${
                  doubleExposure
                    ? 'bg-purple-400 text-[#09090B] border-purple-300'
                    : 'bg-black/60 text-white border-white/15 hover:bg-black/80'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{doubleExposure ? '2x Exp On' : '2x Exp'}</span>
              </button>

              <button
                onClick={() => setRingLight((v) => !v)}
                title="Soft ring-light glow"
                className={`px-3 h-10 rounded-full border text-xs font-extrabold flex items-center gap-1.5 active:scale-90 transition-all cursor-pointer ${
                  ringLight
                    ? 'bg-cyan-300 text-[#09090B] border-cyan-300'
                    : 'bg-black/60 text-white border-white/15 hover:bg-black/80'
                }`}
              >
                <span>✨</span>
                <span className="hidden sm:inline">{ringLight ? 'Light On' : 'Ring Light'}</span>
              </button>

              <button
                onClick={switchCamera}
                title="Flip camera"
                className="w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              >
                <SwitchCamera className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom 3D Stage & Shader Pills */}
            <div className="absolute bottom-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="flex items-center gap-1 bg-black/65 backdrop-blur-md p-1 rounded-full border border-white/10 pointer-events-auto">
                {(
                  [
                    { id: 'card', label: 'Card' },
                    { id: 'orbit', label: 'Orbit' },
                    { id: 'prism', label: 'Prism' },
                    { id: 'crt', label: 'CRT' },
                    { id: 'cube', label: 'Cube' },
                  ] as { id: SpatialMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSpatialMode(m.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                      spatialMode === m.id
                        ? 'bg-cyan-300 text-[#09090B]'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="hidden sm:flex items-center gap-1 bg-black/65 backdrop-blur-md p-1 rounded-full border border-white/10 pointer-events-auto">
                {(
                  [
                    { id: 'natural', label: 'Natural' },
                    { id: 'holo', label: 'Holo' },
                    { id: 'cyber', label: 'Cyber' },
                    { id: 'fisheye', label: 'Fisheye' },
                    { id: 'kaleido', label: 'Prism' },
                    { id: 'bloom', label: 'Bloom' },
                    { id: 'noir', label: 'Noir' },
                    { id: 'golden', label: 'Golden' },
                  ] as { id: SpatialShader; label: string }[]
                ).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSpatialShader(s.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                      spatialShader === s.id
                        ? 'bg-purple-400 text-[#09090B]'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 glass-panel p-4 rounded-2xl">
        {/* Left: Upload Fallback & Retake */}
        <div className="flex items-center gap-2 order-2 sm:order-1">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            multiple
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={photos.length >= 6 || isCountingDown || isAutoSequence}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl glass-pill text-zinc-200 hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload</span>
          </button>

          {photos.length > 0 && (
            <button
              onClick={retakeAll}
              disabled={isCountingDown}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-rose-400/30 text-rose-300 hover:bg-rose-500/10 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
          )}
        </div>

        {/* Center: Main Snap / Sequence / Proceed Buttons */}
        <div className="flex items-center justify-center gap-2.5 order-1 sm:order-2 flex-wrap">
          {isAutoSequence ? (
            <button
              onClick={stopAutoMultiShotSequence}
              className="flex items-center gap-2 bg-rose-500 text-white font-black text-sm px-5 py-3 rounded-2xl active:scale-95 transition-all cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              <span>Pause Auto</span>
            </button>
          ) : photos.length === 0 ? (
            <>
              <button
                onClick={startAutoMultiShotSequence}
                disabled={isCountingDown || !cameraState.isActive}
                className="flex items-center gap-2 bg-white hover:bg-cyan-300 text-[#09090B] font-black text-xs sm:text-sm px-5 py-3.5 rounded-2xl shadow-[0_0_25px_rgba(34,211,238,0.25)] active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Auto 4-Shot</span>
              </button>

              <button
                onClick={snapSinglePhoto}
                disabled={isCountingDown || !cameraState.isActive}
                className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-cyan-300 hover:bg-cyan-200 text-[#09090B] font-black text-xs sm:text-sm active:scale-90 disabled:opacity-40 transition-all cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                <span>Snap Photo</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5 flex-wrap justify-center">
              <button
                onClick={() => onSessionComplete(photos)}
                className="flex items-center gap-2 bg-cyan-300 hover:bg-cyan-200 text-[#09090B] font-black text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-[0_0_25px_rgba(34,211,238,0.3)] active:scale-95 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Open in 3D Studio</span>
              </button>

              {photos.length < 6 && (
                <button
                  onClick={snapSinglePhoto}
                  disabled={isCountingDown || !cameraState.isActive}
                  className="flex items-center gap-1.5 glass-pill hover:bg-white/15 text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-2xl active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>+ Snap #{photos.length + 1}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: 6s Camcorder & Demo fallback */}
        <div className="order-3 flex items-center gap-2">
          <button
            onClick={handleRecord6sClip}
            disabled={!cameraState.isActive || isRecordingClip || isAutoSequence}
            className="flex items-center gap-1.5 text-xs font-bold text-rose-300 hover:text-white glass-pill px-3 py-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40"
            title="Record a 6-second live optical video clip"
          >
            <Video className="w-3.5 h-3.5" />
            <span>{isRecordingClip ? `Rec ${clipProgress}%` : '6s Clip'}</span>
          </button>

          <button
            onClick={() => onUseSamplePhotos(shotCount)}
            className="flex items-center gap-1.5 text-xs font-semibold text-purple-300 hover:text-white glass-pill px-3 py-2 rounded-xl transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sample Roll</span>
          </button>
        </div>
      </div>

      {/* Thumbnails Tray of Captured Photos */}
      <div className="glass-panel p-4 rounded-2xl">
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold text-white font-display">
              Captured Roll ({photos.length})
            </span>
            {photos.length > 0 && (
              <span className="text-[10px] text-cyan-300 font-bold bg-cyan-400/10 border border-cyan-400/30 px-2 py-0.5 rounded-full">
                ready for 3D
              </span>
            )}
          </div>

          {photos.length > 0 && (
            <button
              onClick={() => onSessionComplete(photos)}
              className="text-xs font-black text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Open 3D Studio →</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 items-center">
          {photos.map((photo, idx) => (
            <div
              key={photo.id}
              className="relative w-20 h-24 sm:w-24 sm:h-28 rounded-xl overflow-hidden border border-white/20 bg-black flex-shrink-0 group"
            >
              <img
                src={photo.originalDataUrl}
                alt={`Captured shot ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-1 left-1.5 bg-black/75 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                #{idx + 1}
              </div>
              <button
                onClick={() => deletePhoto(photo.id)}
                disabled={isAutoSequence}
                title="Delete photo"
                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-sm opacity-90 hover:opacity-100 disabled:opacity-30 transition-opacity cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}

          {photos.length === 0 && (
            <div className="w-full py-4 text-center text-xs text-zinc-500 font-medium">
              No shots yet. Click <strong>Auto 4-Shot</strong> or <strong>Snap Photo</strong> to capture into 3D space.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
