import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Download, Play, Pause } from 'lucide-react';
import { CapturedPhoto, BrandingConfig } from '../types';
import { SpatialStage3D, SpatialMode } from './SpatialStage3D';
import { recordCanvasLoop } from '../utils/videoRecorder';
import { AlbumFullError, saveKeep } from '../utils/keeps';
import { printedDate } from '../utils/memoryTitle';
import { CURATED_LOOKS, getFilter } from '../utils/filters';
import { renderPhotoPreview } from '../utils/canvasExport';
import { isIOS, saveOrDownloadImage, triggerBlobDownload, canvasToBlob } from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';
import { KeptPageConfirm } from './KeptPageConfirm';
import { renderStoryFromImage, shareCaption } from '../utils/shareKit';

interface SpatialStudioProps {
  photos: CapturedPhoto[];
  branding?: BrandingConfig;
  onOpenKeeps: () => void;
}

function snapshotOnCream(canvas: HTMLCanvasElement, mime: 'image/png' | 'image/jpeg' = 'image/png', quality = 0.92): string {
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return canvas.toDataURL(mime, quality);
  ctx.fillStyle = '#F6F1EA';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  return out.toDataURL(mime, quality);
}

export const SpatialStudio: React.FC<SpatialStudioProps> = ({
  photos,
  branding,
  onOpenKeeps,
}) => {
  const productName = branding?.productName || 'Kept';
  const [mode, setMode] = useState<SpatialMode>(photos.length >= 3 ? 'cube' : 'card');
  const [lookId, setLookId] = useState(photos[0]?.filterId || 'porcelain');
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [featuredIndex, setFeaturedIndex] = useState<number>(0);
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    photos.slice(0, 4).map((_, i) => i)
  );

  const [memoryTitle, setMemoryTitle] = useState<string>('');
  const [savedToKeeps, setSavedToKeeps] = useState<boolean>(false);
  const [keptImageUrl, setKeptImageUrl] = useState<string | null>(null);
  const [lookedUrls, setLookedUrls] = useState<string[]>([]);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedExt, setRecordedExt] = useState<'webm' | 'mp4'>('webm');
  const [notice, setNotice] = useState<string | null>(null);

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [modalFilename, setModalFilename] = useState('kept-spin.png');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const pickedPhotos = useMemo(() => {
    if (photos.length <= 4) return photos;
    const valid = selectedIndices.filter((i) => i >= 0 && i < photos.length);
    return valid.length > 0 ? valid.map((i) => photos[i]) : photos.slice(0, 4);
  }, [photos, selectedIndices]);

  const orderedImageUrls = useMemo(() => {
    const source = lookedUrls.length === pickedPhotos.length ? lookedUrls : pickedPhotos.map((p) => p.originalDataUrl);
    if (source.length === 0) return [];
    const safeIdx = featuredIndex % source.length;
    return [...source.slice(safeIdx), ...source.slice(0, safeIdx)];
  }, [pickedPhotos, featuredIndex, lookedUrls]);

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      pickedPhotos.map((photo) =>
        renderPhotoPreview({ ...photo, filterId: lookId, filterIntensity: 85 }, 720, 900)
      )
    ).then((urls) => {
      if (!cancelled) setLookedUrls(urls);
    });
    return () => {
      cancelled = true;
    };
  }, [pickedPhotos, lookId]);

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
      triggerBlobDownload(result.blob, `kept-spin-${Date.now()}.${result.extension}`);
      showNotice('The 4-second spin is ready.');
    } catch (err) {
      console.error(err);
      showNotice('This browser cannot keep the spinning video. Download a photo instead.');
    } finally {
      setIsRecording(false);
      setRecordProgress(0);
    }
  };

  const handleSnapshot = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = snapshotOnCream(canvas, 'image/png');
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const filename = `kept-spin-${Date.now()}.png`;

    const out = await saveOrDownloadImage({
      blob,
      dataUrl,
      filename,
      title: productName,
      text: `${memoryTitle} · Kept`,
      onOpenFallbackModal: (url, fn) => {
        setModalImageUrl(url);
        setModalFilename(fn);
        setSaveModalOpen(true);
      },
    });

    if (out.success && out.action !== 'modal') {
      showNotice(isIOS() ? 'Saved to Photos.' : 'Downloaded.');
    }
  };

  const handleStoryStill = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const snapshot = snapshotOnCream(canvas, 'image/jpeg', 0.92);
    const story = await renderStoryFromImage(snapshot, {
      title: memoryTitle.trim() || 'Kept',
      productName: productName,
    });
    const dataUrl = story.toDataURL('image/jpeg', 0.92);
    const blob = await canvasToBlob(story, 'image/jpeg', 0.92);
    const out = await saveOrDownloadImage({
      blob,
      dataUrl,
      filename: `kept-3d-story-${Date.now()}.jpg`,
      title: productName,
      text: shareCaption(memoryTitle, 'story', productName),
      onOpenFallbackModal: (url, fn) => {
        setModalImageUrl(url);
        setModalFilename(fn);
        setSaveModalOpen(true);
      },
    });
    if (out.success && out.action !== 'modal') {
      showNotice(isIOS() ? 'Story saved.' : 'Story downloaded.');
    }
  };

  const handleSaveKeep = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!memoryTitle.trim()) {
      showNotice('Name this page before keeping it.');
      return;
    }
    const dataUrl = snapshotOnCream(canvas, 'image/jpeg', 0.9);
    try {
      await saveKeep({
        memoryTitle: memoryTitle.trim(),
        lookName: `${getFilter(lookId).name} · 3D view`,
        imageDataUrl: dataUrl,
        lookId,
        photos: pickedPhotos.map((photo) => ({
          ...photo,
          filterId: lookId,
          filterIntensity: 85,
          motionFrames: undefined,
        })),
      });
      setSavedToKeeps(true);
      setKeptImageUrl(dataUrl);
    } catch (error) {
      showNotice(error instanceof AlbumFullError ? error.message : 'Could not keep this page.');
    }
  };

  const displayChoices = [
    { id: 'card' as SpatialMode, label: 'Floating photo' },
    { id: 'cube' as SpatialMode, label: 'Photo cube' },
    { id: 'orbit' as SpatialMode, label: 'Orbit' },
  ];

  if (savedToKeeps && keptImageUrl) {
    return (
      <KeptPageConfirm
        imageUrl={keptImageUrl}
        title={memoryTitle.trim() || 'Untitled page'}
        onOpenAlbum={onOpenKeeps}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 sm:py-7 flex flex-col gap-5 text-[#2A2422]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-[#2A2422]">See in 3D</h1>
          <p className="text-sm text-[#6F6560] mt-1">Drag to turn the photos. You can keep a still in the album.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative w-full aspect-[4/3] max-h-[42vh] sm:max-h-none rounded-[14px] overflow-hidden border border-[#2A2422]/10 shadow-paper bg-[#EFE6DC]">
            <SpatialStage3D
              imageUrls={orderedImageUrls}
              mode={mode}
              shader="natural"
              autoSpin={autoSpin}
              interactive={true}
              onCanvasReady={(c) => {
                canvasRef.current = c;
              }}
            />

            <div className="pointer-events-none absolute top-3.5 left-4 px-2.5 py-1 rounded-full bg-[#FFFCF8]/90 border border-[#2A2422]/10 text-[11px] text-[#6F6560]">
              Drag to spin
            </div>

            <button
              onClick={() => setAutoSpin((s) => !s)}
              className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-full bg-[#FFFCF8] border border-[#2A2422]/10 text-xs font-semibold text-[#2A2422] flex items-center gap-1.5 cursor-pointer"
            >
              {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{autoSpin ? 'Spinning' : 'Paused'}</span>
            </button>

            {isRecording && (
              <div className="absolute bottom-4 inset-x-4 bg-[#FFFCF8] border border-[#2A2422]/10 rounded-[12px] p-3 flex items-center justify-between gap-3">
                <p className="text-sm text-[#2A2422]">Saving a 4-second spin…</p>
                <span className="text-xs text-[#6F6560]">{recordProgress}%</span>
              </div>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs text-[#6F6560] whitespace-nowrap mr-1">
                {photos.length > 4 ? `Pick 4 (${selectedIndices.length}/4)` : 'Front photo'}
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
                    className={`relative w-12 h-14 rounded-[10px] overflow-hidden border flex-shrink-0 cursor-pointer ${
                      isPicked ? 'border-[#2A2422]' : 'border-[#2A2422]/15 opacity-45'
                    }`}
                  >
                    <img src={p.originalDataUrl} alt={`Shot ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="card-paper p-4 space-y-2.5">
            <p className="text-sm text-[#6F6560]">How it turns</p>
            <div className="grid grid-cols-3 gap-2">
              {displayChoices.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`chip ${mode === m.id ? 'chip-active' : ''}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="card-paper p-4 space-y-2.5">
            <p className="text-sm text-[#6F6560]">Look</p>
            <div className="flex flex-wrap gap-2">
              {CURATED_LOOKS.map((look) => (
                <button
                  key={look.id}
                  onClick={() => setLookId(look.id)}
                  className={`chip ${lookId === look.id ? 'chip-active' : ''}`}
                >
                  {look.name}
                </button>
              ))}
            </div>
          </div>

          <div className="card-paper p-4 space-y-3">
            <label className="text-sm text-[#6F6560]" htmlFor="spatial-name">
              Name this page
            </label>
            <input
              id="spatial-name"
              type="text"
              value={memoryTitle}
              onChange={(e) => setMemoryTitle(e.target.value)}
              placeholder="Window light, Maya’s visit…"
              className="w-full px-3 py-2 font-serif text-xl rounded-[12px] border border-[#2A2422]/10 bg-[#F6F1EA] focus:outline-none"
            />
            <p className="text-xs text-[#6F6560]">{printedDate()}</p>

            <button type="button" onClick={handleSaveKeep} disabled={!memoryTitle.trim()} className="btn-primary w-full">
              {savedToKeeps ? 'Kept in album' : 'Keep in album'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleSnapshot} className="btn-secondary">
                <Download className="w-4 h-4" />
                Download
              </button>
              <button type="button" onClick={handleRecordLoop} disabled={isRecording} className="btn-secondary">
                {isRecording ? `${recordProgress}%` : 'Keep 4s spin'}
              </button>
            </div>

            <button type="button" onClick={handleStoryStill} className="btn-secondary w-full">
              Download a story
            </button>

            {savedToKeeps && (
              <button type="button" onClick={onOpenKeeps} className="btn-secondary w-full">
                Open album
              </button>
            )}

            {recordedVideoUrl && (
              <div className="pt-2 border-t border-[#2A2422]/10 space-y-2">
                <p className="text-sm text-[#6F6560]">Spinning page</p>
                <video
                  src={recordedVideoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full rounded-[12px] border border-[#2A2422]/10"
                />
              </div>
            )}

            {notice && (
              <p className="text-center text-sm text-[#2A2422] bg-[#E7C8C4]/50 py-2 px-3 rounded-[12px]">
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
