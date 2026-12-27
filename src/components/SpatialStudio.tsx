import React, { useState, useRef, useMemo } from 'react';
import {
  Video,
  Download,
  RotateCcw,
  BookmarkPlus,
  Heart,
  Play,
  Pause,
  Sparkles,
  Box,
  Film,
} from 'lucide-react';
import { CapturedPhoto, BrandingConfig } from '../types';
import { SpatialStage3D, SpatialMode, SpatialShader } from './SpatialStage3D';
import { recordCanvasLoop } from '../utils/videoRecorder';
import { exportLivingStripVideo } from '../utils/livingStrip';
import { saveKeep } from '../utils/keeps';
import { softMemoryTitle } from '../utils/memoryTitle';
import { isIOS, saveOrDownloadImage, triggerBlobDownload } from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';

interface SpatialStudioProps {
  photos: CapturedPhoto[];
  branding: BrandingConfig;
  onRetake: () => void;
  onOpenClassicStrip: () => void;
  onOpenKeeps: () => void;
}

export const SpatialStudio: React.FC<SpatialStudioProps> = ({
  photos,
  branding,
  onRetake,
  onOpenClassicStrip,
  onOpenKeeps,
}) => {
  const [mode, setMode] = useState<SpatialMode>(photos.length >= 3 ? 'cube' : 'orbit');
  const [shader, setShader] = useState<SpatialShader>('holo');
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [featuredIndex, setFeaturedIndex] = useState<number>(0);
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    photos.slice(0, 4).map((_, i) => i)
  );

  const [memoryTitle, setMemoryTitle] = useState<string>(() => softMemoryTitle());
  const [savedToKeeps, setSavedToKeeps] = useState<boolean>(false);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedExt, setRecordedExt] = useState<'webm' | 'mp4'>('webm');
  const [notice, setNotice] = useState<string | null>(null);

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [modalFilename, setModalFilename] = useState('click-and-keep-3d.png');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pickedPhotos = useMemo(() => {
    if (photos.length <= 4) return photos;
    const valid = selectedIndices.filter((i) => i >= 0 && i < photos.length);
    return valid.length > 0 ? valid.map((i) => photos[i]) : photos.slice(0, 4);
  }, [photos, selectedIndices]);

  // Order photos so the selected photo is first (front face / main card)
  const orderedImageUrls = useMemo(() => {
    if (pickedPhotos.length === 0) return [];
    const safeIdx = featuredIndex % pickedPhotos.length;
    const reordered = [
      ...pickedPhotos.slice(safeIdx),
      ...pickedPhotos.slice(0, safeIdx),
    ];
    return reordered.map((p) => p.originalDataUrl);
  }, [pickedPhotos, featuredIndex]);

  const togglePickIndex = (idx: number) => {
    setSelectedIndices((prev) => {
      if (prev.includes(idx)) {
        return prev.length > 1 ? prev.filter((i) => i !== idx) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), idx];
      }
      return [...prev, idx];
    });
  };

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleRecordLoop = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording) return;

    setIsRecording(true);
    setRecordProgress(0);
    setAutoSpin(true);

    try {
      const result = await recordCanvasLoop(canvas, 4000, (pct) => setRecordProgress(pct));
      setRecordedVideoUrl(result.url);
      setRecordedExt(result.extension);
      triggerBlobDownload(result.blob, `spatial-3d-${Date.now()}.${result.extension}`);
      showNotice(`4s 3D motion loop ready (.${result.extension}) 🎬`);
    } catch (err) {
      console.error(err);
      showNotice('3D video recording is not supported in this browser — try HD Snapshot!');
    } finally {
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  const handleLivingStrip = async () => {
    if (isRecording || pickedPhotos.length === 0) return;
    setIsRecording(true);
    setRecordProgress(0);
    try {
      const result = await exportLivingStripVideo(pickedPhotos, memoryTitle, (pct) =>
        setRecordProgress(pct)
      );
      setRecordedVideoUrl(result.url);
      setRecordedExt(result.extension);
      triggerBlobDownload(result.blob, `living-strip-${Date.now()}.${result.extension}`);
      showNotice(`Living 4-Cut video ready (.${result.extension}) 🎞️`);
    } catch (err) {
      console.error(err);
      showNotice('Living Strip video is not supported in this browser.');
    } finally {
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  const handleSnapshot = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const filename = `click-and-keep-3d-${Date.now()}.png`;

    const out = await saveOrDownloadImage({
      blob,
      dataUrl,
      filename,
      title: branding.productName,
      text: `${memoryTitle} · 3D Spatial Memory`,
      onOpenFallbackModal: (url, fn) => {
        setModalImageUrl(url);
        setModalFilename(fn);
        setSaveModalOpen(true);
      },
    });

    if (out.success && out.action !== 'modal') {
      showNotice(isIOS() ? '3D Snapshot saved to Photos ✨' : '3D Snapshot downloaded ✨');
    }
  };

  const handleSaveKeep = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    await saveKeep({
      memoryTitle: memoryTitle.trim() || softMemoryTitle(),
      lookName: `3D ${mode.toUpperCase()} · ${shader}`,
      imageDataUrl: dataUrl,
      mood: '🧊',
    });
    setSavedToKeeps(true);
    showNotice('Saved to your 3D Keeps vault');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 sm:py-7 flex flex-col gap-6 text-[#FAFAFA]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 glass-panel p-4 sm:p-5 rounded-2xl">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-black text-white font-display">3D Spatial Studio</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-400/15 text-purple-300 border border-purple-400/30">
              INTERACTIVE WEBGL
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Drag to rotate your memory in 3D, switch shaders, or export a 4-second 3D motion loop.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenClassicStrip}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl glass-pill text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Film className="w-3.5 h-3.5 text-cyan-300" />
            <span>2D Strip Maker</span>
          </button>

          <button
            onClick={onRetake}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl glass-pill text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake</span>
          </button>
        </div>
      </div>

      {/* Main 3D Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 3D Stage (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative w-full aspect-[4/3] rounded-3xl glass-panel overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.75)]">
            <SpatialStage3D
              imageUrls={orderedImageUrls}
              mode={mode}
              shader={shader}
              autoSpin={autoSpin}
              interactive={true}
              onCanvasReady={(c) => {
                canvasRef.current = c;
              }}
            />

            <div className="pointer-events-none absolute top-3.5 left-4 px-2.5 py-1 rounded-full bg-black/55 border border-white/10 text-[10px] font-mono text-zinc-300">
              DRAG TO SPIN · 100% ON-DEVICE
            </div>

            <button
              onClick={() => setAutoSpin((s) => !s)}
              className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
            >
              {autoSpin ? <Pause className="w-3.5 h-3.5 text-cyan-300" /> : <Play className="w-3.5 h-3.5 text-cyan-300" />}
              <span>{autoSpin ? 'Spinning' : 'Paused'}</span>
            </button>

            {isRecording && (
              <div className="absolute bottom-4 inset-x-4 bg-black/80 backdrop-blur-md border border-cyan-400/40 rounded-2xl p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span>Recording 4s 3D Motion Loop...</span>
                </div>
                <span className="font-mono text-xs font-bold text-white">{recordProgress}%</span>
              </div>
            )}
          </div>

          {/* Photo Selector Strip (Pick Best 4 + Front Face) */}
          {photos.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-[11px] font-bold text-zinc-400 whitespace-nowrap mr-1">
                {photos.length > 4 ? `Pick 4 (${selectedIndices.length}/4):` : 'Front Face:'}
              </span>
              {photos.map((p, idx) => {
                const isPicked = photos.length <= 4 || selectedIndices.includes(idx);
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      if (photos.length > 4) togglePickIndex(idx);
                      setFeaturedIndex(idx % Math.max(1, pickedPhotos.length));
                    }}
                    className={`relative w-12 h-14 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all cursor-pointer ${
                      isPicked
                        ? 'border-cyan-300 scale-105 shadow-[0_0_15px_rgba(34,211,238,0.35)]'
                        : 'border-white/15 opacity-45 hover:opacity-80'
                    }`}
                  >
                    <img src={p.originalDataUrl} alt={`Shot ${idx + 1}`} className="w-full h-full object-cover" />
                    {photos.length > 4 && isPicked && (
                      <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-cyan-300 text-[#09090B] text-[9px] font-black flex items-center justify-center">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: 3D Controls & Export (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* 3D Geometry Mode */}
          <div className="glass-panel p-4 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-zinc-300">
              <Box className="w-4 h-4 text-cyan-300" />
              <span>3D Object Mode</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-2">
              {(
                [
                  { id: 'cube', label: '3D Cube' },
                  { id: 'orbit', label: 'Orbit Stage' },
                  { id: 'prism', label: 'Holo Prism' },
                  { id: 'crt', label: 'Curved CRT' },
                  { id: 'card', label: 'Glass Card' },
                ] as { id: SpatialMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    mode === m.id
                      ? 'bg-cyan-300 text-[#09090B]'
                      : 'glass-pill text-zinc-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* WebGL Shader Mode */}
          <div className="glass-panel p-4 rounded-2xl space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-zinc-300">
              <Sparkles className="w-4 h-4 text-purple-300" />
              <span>WebGL Shader</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'holo', label: 'Hologram' },
                  { id: 'cyber', label: 'Cyber' },
                  { id: 'fisheye', label: 'Fisheye' },
                  { id: 'kaleido', label: 'Prism' },
                  { id: 'bloom', label: 'Bloom' },
                  { id: 'natural', label: 'Natural' },
                  { id: 'noir', label: 'Noir' },
                  { id: 'golden', label: 'Golden' },
                ] as { id: SpatialShader; label: string }[]
              ).map((s) => (
                <button
                  key={s.id}
                  onClick={() => setShader(s.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    shader === s.id
                      ? 'bg-purple-400 text-[#09090B]'
                      : 'glass-pill text-zinc-300 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Memory Title + Export */}
          <div className="glass-panel p-4 rounded-2xl space-y-3">
            <input
              type="text"
              value={memoryTitle}
              onChange={(e) => setMemoryTitle(e.target.value)}
              placeholder="Name this 3D memory..."
              className="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl bg-black/40 border border-white/15 text-white placeholder-zinc-500 focus:border-cyan-300 focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleRecordLoop}
                disabled={isRecording}
                className="flex items-center justify-center gap-1.5 bg-cyan-300 hover:bg-cyan-200 text-[#09090B] font-black text-xs py-3.5 px-3 rounded-2xl shadow-[0_0_25px_rgba(34,211,238,0.28)] active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>{isRecording ? `${recordProgress}%` : '4s 3D Loop'}</span>
              </button>

              <button
                onClick={handleLivingStrip}
                disabled={isRecording}
                className="flex items-center justify-center gap-1.5 bg-purple-400 hover:bg-purple-300 text-[#09090B] font-black text-xs py-3.5 px-3 rounded-2xl active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Film className="w-4 h-4" />
                <span>{isRecording ? `${recordProgress}%` : 'Living 4-Cut'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleSnapshot}
                className="flex items-center justify-center gap-2 glass-pill hover:bg-white/15 text-white font-bold text-xs py-3 rounded-xl active:scale-95 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-cyan-300" />
                <span>HD Snapshot</span>
              </button>

              <button
                onClick={handleSaveKeep}
                className={`flex items-center justify-center gap-2 font-bold text-xs py-3 rounded-xl active:scale-95 transition-all cursor-pointer ${
                  savedToKeeps
                    ? 'bg-emerald-400/20 border border-emerald-400/40 text-emerald-300'
                    : 'glass-pill hover:bg-white/15 text-white'
                }`}
              >
                {savedToKeeps ? (
                  <>
                    <Heart className="w-4 h-4 fill-emerald-300 text-emerald-300" />
                    <span>In Keeps</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4 text-purple-300" />
                    <span>Save to Keeps</span>
                  </>
                )}
              </button>
            </div>

            {savedToKeeps && (
              <button
                onClick={onOpenKeeps}
                className="w-full text-xs font-bold text-cyan-300 hover:underline py-0.5 cursor-pointer"
              >
                Open 3D Keeps Vault →
              </button>
            )}

            {recordedVideoUrl && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <p className="text-[11px] font-bold text-zinc-400">Latest 3D Loop Preview (.{recordedExt}):</p>
                <video
                  src={recordedVideoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full rounded-xl border border-white/15"
                />
              </div>
            )}

            {notice && (
              <p className="text-center text-xs font-bold text-cyan-300 bg-cyan-400/10 py-2 px-3 rounded-xl border border-cyan-400/25">
                {notice}
              </p>
            )}
          </div>
        </div>
      </div>

      <SaveToPhotosModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        imageUrl={modalImageUrl}
        filename={modalFilename}
      />
    </div>
  );
};
