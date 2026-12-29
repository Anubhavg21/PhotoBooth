import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, SwitchCamera, Play, RotateCcw, Upload, Trash2, AlertCircle, Pause, ZoomIn } from 'lucide-react';
import { ShotCount, CountdownDuration, CapturedPhoto } from '../types';
import { useCamera } from '../hooks/useCamera';
import { playCountdownBeep, playCameraShutterSound } from '../utils/audio';
import { CURATED_LOOKS, getFilter } from '../utils/filters';

interface CameraCaptureProps {
  onSessionComplete: (photos: CapturedPhoto[]) => void;
  onUseSamplePhotos: (count: ShotCount) => void;
  onBack?: () => void;
  initialShotCount?: ShotCount;
  preferredFilter?: string;
  together?: boolean;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const MAX_SHOTS = 4;

export const CameraCapture: React.FC<CameraCaptureProps> = ({
  onSessionComplete,
  onUseSamplePhotos,
  initialShotCount = 4,
  preferredFilter = 'porcelain',
  together = false,
}) => {
  const [shotCount, setShotCount] = useState<ShotCount>(
    together ? 2 : initialShotCount === 6 ? 4 : initialShotCount
  );
  const [countdownDuration, setCountdownDuration] = useState<CountdownDuration>(3);
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [activeLook, setActiveLook] = useState<string>(preferredFilter || 'porcelain');
  const [person, setPerson] = useState<1 | 2>(1);
  const [waitingForPass, setWaitingForPass] = useState(false);
  const [firstPersonCount, setFirstPersonCount] = useState(0);
  const [compactPhone, setCompactPhone] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : true
  );

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const sync = () => setCompactPhone(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  const motionBufferRef = useRef<string[]>([]);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const [isFlashing, setIsFlashing] = useState(false);
  const [isAutoSequence, setIsAutoSequence] = useState(false);
  const [betweenShotsPrompt, setBetweenShotsPrompt] = useState<string | null>(null);

  const photosRef = useRef<CapturedPhoto[]>([]);
  const shotCountRef = useRef<ShotCount>(shotCount);
  const countdownDurationRef = useRef<CountdownDuration>(3);
  const isAutoSequenceRef = useRef<boolean>(false);
  const isSingleCapturingRef = useRef<boolean>(false);
  const activeFilterRef = useRef<string>(activeLook);

  const { videoRef, state: cameraState, startCamera, stopCamera, switchCamera, captureFrame, setZoom } = useCamera();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    activeFilterRef.current = activeLook;
  }, [activeLook]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      isAutoSequenceRef.current = false;
      isSingleCapturingRef.current = false;
    };
  }, [startCamera, stopCamera]);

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
      const next = [...motionBufferRef.current, offscreen.toDataURL('image/jpeg', 0.65)];
      if (next.length > 10) next.shift();
      motionBufferRef.current = next;
    }, 120);
    return () => window.clearInterval(timer);
  }, [cameraState.isActive, cameraState.facingMode, videoRef]);

  const takeSnapshot = useCallback(() => {
    playCameraShutterSound();
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 450);
    const frame = captureFrame();
    if (!frame) return null;
    return {
      id: `photo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      originalDataUrl: frame,
      filterId: activeFilterRef.current || 'porcelain',
      filterIntensity: 85,
      timestamp: Date.now(),
      motionFrames: [...motionBufferRef.current, frame],
    } as CapturedPhoto;
  }, [captureFrame]);

  const maybeAskToPass = (nextPhotos: CapturedPhoto[]) => {
    if (!together || person !== 1) return;
    const firstTurnTarget = Math.min(2, shotCountRef.current);
    if (nextPhotos.length >= firstTurnTarget && nextPhotos.length < MAX_SHOTS) {
      setWaitingForPass(true);
    }
  };

  const startAutoMultiShotSequence = async () => {
    if (isAutoSequenceRef.current || isCountingDown || !cameraState.isActive || waitingForPass) return;
    const targetCount =
      together && person === 1
        ? Math.min(2, shotCountRef.current)
        : together && person === 2
          ? Math.min(MAX_SHOTS, firstPersonCount + shotCountRef.current)
          : shotCountRef.current;
    isAutoSequenceRef.current = true;
    setIsAutoSequence(true);
    setBetweenShotsPrompt(null);

    while (isAutoSequenceRef.current && photosRef.current.length < targetCount) {
      const shotIdx = photosRef.current.length;
      if (shotIdx > 0) {
        setBetweenShotsPrompt(`Photo ${shotIdx + 1} of ${targetCount}`);
        await delay(900);
        if (!isAutoSequenceRef.current) break;
        setBetweenShotsPrompt(null);
      }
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
      const photo = takeSnapshot();
      if (photo) {
        const nextPhotos = [...photosRef.current, photo];
        photosRef.current = nextPhotos;
        setPhotos(nextPhotos);
      }
      await delay(750);
    }

    if (isAutoSequenceRef.current && photosRef.current.length >= targetCount) {
      isAutoSequenceRef.current = false;
      setIsAutoSequence(false);
      if (together && person === 1) {
        setWaitingForPass(true);
        return;
      }
      setBetweenShotsPrompt('Making your page…');
      await delay(700);
      onSessionComplete(photosRef.current);
    }
  };

  const stopAutoMultiShotSequence = () => {
    isAutoSequenceRef.current = false;
    setIsAutoSequence(false);
    setIsCountingDown(false);
    setBetweenShotsPrompt(null);
  };

  const snapSinglePhoto = async () => {
    if (isCountingDown || isAutoSequenceRef.current || isSingleCapturingRef.current || !cameraState.isActive) return;
    if (photosRef.current.length >= MAX_SHOTS || waitingForPass) return;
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
      maybeAskToPass(nextPhotos);
      const personTwoTarget = Math.min(MAX_SHOTS, firstPersonCount + shotCountRef.current);
      if (
        (!together && nextPhotos.length >= shotCountRef.current) ||
        (together && person === 2 && nextPhotos.length >= personTwoTarget)
      ) {
        await delay(500);
        onSessionComplete(nextPhotos);
      }
    }
    isSingleCapturingRef.current = false;
  };

  const deletePhoto = (id: string) => {
    const nextPhotos = photosRef.current.filter((p) => p.id !== id);
    photosRef.current = nextPhotos;
    setPhotos(nextPhotos);
  };

  const retakeAll = () => {
    stopAutoMultiShotSequence();
    photosRef.current = [];
    setPhotos([]);
    setPerson(1);
    setWaitingForPass(false);
    setFirstPersonCount(0);
  };

  const handleSelectLook = (filterId: string) => {
    setActiveLook(filterId);
    if (photosRef.current.length > 0) {
      const updated = photosRef.current.map((p) => ({ ...p, filterId, filterIntensity: 85 }));
      photosRef.current = updated;
      setPhotos(updated);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remainingSlots = MAX_SHOTS - photosRef.current.length;
    Array.from(files)
      .slice(0, remainingSlots)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          if (!result) return;
          const nextPhotos = [
            ...photosRef.current,
            {
              id: `upload_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              originalDataUrl: result,
              filterId: activeFilterRef.current || 'porcelain',
              filterIntensity: 85,
              timestamp: Date.now(),
            },
          ];
          photosRef.current = nextPhotos;
          setPhotos(nextPhotos);
          maybeAskToPass(nextPhotos);
          if (
            together &&
            person === 2 &&
            nextPhotos.length >= Math.min(MAX_SHOTS, firstPersonCount + shotCountRef.current)
          ) {
            onSessionComplete(nextPhotos);
          }
        };
        reader.readAsDataURL(file);
      });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const activeFilterDef = getFilter(activeLook);
  const liveCssFilter = activeFilterDef.cssFilter(85);
  const previewZoom = cameraState.hardwareZoom ? 1 : cameraState.zoom;
  const videoTransform = `${cameraState.facingMode === 'user' ? 'scaleX(-1) ' : ''}scale(${previewZoom})`;
  const showZoomUnavailable = cameraState.isActive && !cameraState.zoomAvailable;

  return (
    <div
      className={`mx-auto text-[#2A2422] ${
        compactPhone
          ? 'h-[calc(100dvh-4.35rem)] max-w-5xl px-3 py-2 flex flex-col gap-2 overflow-hidden'
          : 'max-w-5xl px-4 py-4 sm:py-6 flex flex-col gap-3'
      }`}
    >
      <div className={`flex ${compactPhone ? 'items-center justify-between gap-2' : 'flex-col sm:flex-row sm:items-end justify-between gap-3'}`}>
        <div className="min-w-0">
          <h1 className={`font-serif text-[#2A2422] ${compactPhone ? 'text-2xl leading-none' : 'text-3xl'}`}>
            {together ? (person === 1 ? 'Your photos' : 'Their photos') : 'Camera'}
          </h1>
          {!compactPhone && (
            <p className="text-sm text-[#6F6560] mt-1">
              {together
                ? person === 1
                  ? 'Take one or two photos, then let the next person add theirs.'
                  : 'Add one or two photos, then make one shared page.'
                : photos.length === 0
                  ? 'Take 1 to 4 photos, or upload from your gallery.'
                  : photos.length >= shotCount
                    ? 'These photos are ready. Make the page.'
                    : `${photos.length} of ${shotCount} ready.`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <div className="inline-flex items-center bg-[#EFE6DC] p-1 rounded-[12px]">
            {((together ? [1, 2] : [1, 2, 3, 4]) as ShotCount[]).map((cnt) => (
              <button
                key={cnt}
                disabled={isAutoSequence || isCountingDown}
                onClick={() => setShotCount(cnt)}
                className={`chip ${shotCount === cnt ? 'chip-active' : ''}`}
              >
                {cnt}
              </button>
            ))}
          </div>
          <div className="inline-flex items-center bg-[#EFE6DC] p-1 rounded-[12px]">
            {([1, 3, 5] as CountdownDuration[]).map((sec) => (
              <button
                key={sec}
                disabled={isAutoSequence || isCountingDown}
                onClick={() => setCountdownDuration(sec)}
                className={`chip ${countdownDuration === sec ? 'chip-active' : ''}`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`relative w-full bg-[#1C1816] rounded-[14px] overflow-hidden flex items-center justify-center ${
          compactPhone ? 'flex-1 min-h-0' : 'aspect-[4/3] sm:aspect-[16/10] max-h-[360px] lg:max-h-[420px]'
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            filter: liveCssFilter,
            transform: videoTransform,
          }}
          className={`w-full h-full object-cover ${cameraState.isActive ? 'opacity-100' : 'opacity-0'}`}
        />

        {isFlashing && <div className="absolute inset-0 bg-white z-40 animate-flash pointer-events-none" />}

        {betweenShotsPrompt && (
          <div className="absolute top-4 inset-x-4 z-30 flex items-center justify-between bg-[#FFFCF8] text-[#2A2422] px-4 py-2.5 rounded-[12px]">
            <span className="text-sm font-semibold">{betweenShotsPrompt}</span>
            <button onClick={stopAutoMultiShotSequence} className="btn-secondary text-xs min-h-0 py-1.5">
              Pause
            </button>
          </div>
        )}

        {isCountingDown && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/35">
            <div className="w-24 h-24 rounded-full bg-[#FFFCF8] flex items-center justify-center">
              <span className="text-5xl font-serif text-[#2A2422]">{countdownValue}</span>
            </div>
          </div>
        )}

        {waitingForPass && (
          <div className="absolute inset-0 z-40 bg-[#F6F1EA] flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="font-serif text-2xl">{compactPhone ? 'Pass the phone' : 'Next person'}</p>
            <p className="text-sm text-[#6F6560] max-w-xs">The next person can add their photos. Then you make one page together.</p>
            <button
              type="button"
              onClick={() => {
                setFirstPersonCount(photosRef.current.length);
                setPerson(2);
                setWaitingForPass(false);
              }}
              className="btn-primary"
            >
              Continue
            </button>
          </div>
        )}

        {!cameraState.isActive && !waitingForPass && photos.length === 0 && (
          <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center bg-[#F6F1EA]">
            {cameraState.isLoading ? (
              <p className="text-sm text-[#6F6560]">Opening camera…</p>
            ) : (
              <div className="max-w-md flex flex-col items-center gap-3">
                <AlertCircle className="w-7 h-7 text-[#2A2422]" />
                <h3 className="font-serif text-xl">Camera is off</h3>
                <p className="text-sm text-[#6F6560] leading-relaxed">
                  {cameraState.error || 'Allow camera access, upload photos, or use sample photos.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button onClick={() => startCamera()} className="btn-secondary">
                    Try again
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} className="btn-primary">
                    Upload photos
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {cameraState.isActive && !waitingForPass && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
            {cameraState.hasMultipleCameras && (
              <button
                onClick={switchCamera}
                disabled={isCountingDown || isAutoSequence}
                className="btn-secondary min-h-0 py-2"
              >
                <SwitchCamera className="w-4 h-4" />
                {cameraState.facingMode === 'user' ? 'Front' : 'Back'}
              </button>
            )}
          </div>
        )}

        {cameraState.isActive && !waitingForPass && cameraState.zoomAvailable && (
          <div className="absolute left-3 right-3 bottom-3 z-20 flex items-center gap-2 rounded-[12px] bg-[#1C1816]/72 px-3 py-2">
            <ZoomIn className="w-4 h-4 text-[#FFFCF8] shrink-0" />
            <input
              type="range"
              min={cameraState.zoomMin}
              max={cameraState.zoomMax}
              step={cameraState.zoomStep}
              value={cameraState.zoom}
              disabled={isCountingDown || isAutoSequence}
              onChange={(e) => {
                void setZoom(Number(e.target.value));
              }}
              aria-label="Camera zoom"
              className="flex-1 accent-[#FFFCF8]"
            />
            <span className="text-xs font-semibold text-[#FFFCF8] w-10 text-right">
              {cameraState.zoom.toFixed(1)}x
            </span>
          </div>
        )}

        {showZoomUnavailable && (
          <p className="absolute left-3 right-3 bottom-3 z-20 text-center text-xs text-[#FFFCF8] bg-[#1C1816]/72 rounded-[12px] px-3 py-2">
            This camera cannot zoom.
          </p>
        )}
      </div>

      <div className={compactPhone ? 'shrink-0 order-4' : 'card-paper p-3'}>
        {!compactPhone && <p className="text-sm text-[#6F6560] mb-2">Look</p>}
        <div className={`flex items-center gap-2 ${compactPhone ? 'overflow-x-auto no-scrollbar pb-0.5' : 'flex-wrap'}`}>
          {compactPhone && <span className="text-xs text-[#6F6560] shrink-0">Look</span>}
          {CURATED_LOOKS.map((look) => (
            <button
              key={look.id}
              onClick={() => handleSelectLook(look.id)}
              disabled={isAutoSequence}
              className={`chip shrink-0 ${activeLook === look.id ? 'chip-active' : ''}`}
            >
              {look.name}
            </button>
          ))}
        </div>
      </div>

      <div className={`${compactPhone ? 'shrink-0 order-3' : 'card-paper p-4'} flex flex-col sm:flex-row items-center justify-between gap-2`}>
        <div className="flex items-center gap-2">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" multiple className="hidden" />
          {(cameraState.isActive || photos.length > 0) && (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={photos.length >= MAX_SHOTS || isCountingDown || isAutoSequence || waitingForPass}
              className="btn-secondary"
            >
              <Upload className="w-4 h-4" />
              Upload
            </button>
          )}
          {photos.length > 0 && (
            <button onClick={retakeAll} disabled={isCountingDown} className="btn-text text-sm text-[#9C3D3D]">
              <RotateCcw className="w-4 h-4" />
              Start over
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 flex-wrap w-full sm:w-auto">
          {isAutoSequence ? (
            <button onClick={stopAutoMultiShotSequence} className="btn-secondary">
              <Pause className="w-4 h-4" />
              Pause
            </button>
          ) : photos.length === 0 ? (
            cameraState.isActive ? (
              <>
                <button onClick={startAutoMultiShotSequence} disabled={isCountingDown} className="btn-primary flex-1 sm:flex-none">
                  <Play className="w-4 h-4" />
                  Take {shotCount} {shotCount === 1 ? 'photo' : 'photos'}
                </button>
                <button onClick={snapSinglePhoto} disabled={isCountingDown} className="btn-secondary flex-1 sm:flex-none">
                  <Camera className="w-4 h-4" />
                  Take one
                </button>
              </>
            ) : (
              <p className="text-sm text-[#6F6560]">
                {together
                  ? person === 1
                    ? compactPhone
                      ? 'Camera is off. Upload your photos, then pass the phone.'
                      : 'Camera is off. Upload your photos, then the next person can add theirs.'
                    : 'Camera is off. Upload the rest of the photos.'
                  : 'Camera is off. Upload photos to make a page.'}
              </p>
            )
          ) : (
            <>
              <button onClick={() => onSessionComplete(photos)} className="btn-primary flex-1 sm:flex-none" disabled={waitingForPass}>
                Make the page
              </button>
              {photos.length < MAX_SHOTS && !waitingForPass && (
                <button onClick={snapSinglePhoto} disabled={isCountingDown || !cameraState.isActive} className="btn-secondary flex-1 sm:flex-none">
                  <Camera className="w-4 h-4" />
                  Take another
                </button>
              )}
            </>
          )}
        </div>

        {!together && !compactPhone && (
          <button onClick={() => onUseSamplePhotos(shotCount)} className="btn-text text-sm">
            Use sample photos
          </button>
        )}
      </div>

      {compactPhone && !together && (
        <button onClick={() => onUseSamplePhotos(shotCount)} className="btn-text text-sm order-5 self-center">
          Use sample photos
        </button>
      )}

      {(!compactPhone || photos.length > 0) && (
        <div className={`${compactPhone ? 'shrink-0 order-6' : 'card-paper p-4'}`}>
          {!compactPhone && <p className="text-sm text-[#6F6560] mb-3">Photos ({photos.length})</p>}
          <div className="flex flex-wrap gap-2.5 items-center">
            {photos.map((photo, idx) => (
              <div key={photo.id} className={`relative rounded-[12px] overflow-hidden bg-[#E8DDD4] ${compactPhone ? 'w-12 h-14' : 'w-20 h-24'}`}>
                <img
                  src={photo.originalDataUrl}
                  alt={`Photo ${idx + 1}`}
                  style={{ filter: getFilter(photo.filterId).cssFilter(photo.filterIntensity) }}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => deletePhoto(photo.id)}
                  disabled={isAutoSequence}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#2A2422] text-white flex items-center justify-center"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            {photos.length === 0 && (
              <p className="w-full py-3 text-center text-sm text-[#6F6560]">No photos yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
