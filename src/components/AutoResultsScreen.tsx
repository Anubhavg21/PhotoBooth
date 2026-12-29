import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CapturedPhoto, LayoutId, PhotoCrop } from '../types';
import { renderCompositionToCanvas } from '../utils/canvasExport';
import { FRAME_CATALOG, defaultLayoutForCount } from '../utils/frameCatalog';
import { PhotoFrameAdjust, cropFromDrag } from './PhotoFrameAdjust';
import { ShareFormatPicker } from './ShareFormatPicker';
import { ShareCaptionBar } from './ShareCaptionBar';
import { CarouselPreview } from './CarouselPreview';
import { renderCarouselSlides, renderShareFormat, SHARE_FORMATS, ShareFormat } from '../utils/shareKit';
import { AlbumFullError, countKeeps, Keep, MAX_KEEPS, saveKeep } from '../utils/keeps';
import { displayDate, printedDate } from '../utils/memoryTitle';
import { CURATED_LOOKS, getFilter } from '../utils/filters';
import { buildPageConfig, pageStyleName } from '../utils/pageStyles';
import {
  isIOS,
  canvasToBlob,
  saveOrDownloadImage,
  saveOrDownloadMultipleImages,
  triggerBlobDownload,
} from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';
import { KeptPageConfirm } from './KeptPageConfirm';

const SHARE_LABEL = (format: ShareFormat) =>
  SHARE_FORMATS.find((item) => item.id === format)?.label || 'Share';

interface AutoResultsScreenProps {
  photos: CapturedPhoto[];
  editingKeep?: Keep | null;
  duplicatingKeep?: Keep | null;
  suggestedTitle?: string;
  onUpdatePhotos: (photos: CapturedPhoto[]) => void;
  onRetake: () => void;
  onOpenKeeps?: () => void;
  onOpenSpatial?: () => void;
}

export const AutoResultsScreen: React.FC<AutoResultsScreenProps> = ({
  photos,
  editingKeep,
  duplicatingKeep,
  suggestedTitle = '',
  onUpdatePhotos,
  onRetake,
  onOpenKeeps,
  onOpenSpatial,
}) => {
  const sourceKeep = editingKeep || duplicatingKeep || null;
  const [layoutId, setLayoutId] = useState<LayoutId>(
    () => sourceKeep?.layoutId || defaultLayoutForCount(photos.length)
  );
  const [lookId, setLookId] = useState(sourceKeep?.lookId || photos[0]?.filterId || 'porcelain');
  const [studioTab, setStudioTab] = useState<'look' | 'page' | 'adjust' | 'share'>('page');
  const [adjustIndex, setAdjustIndex] = useState(0);
  const [memoryTitle, setMemoryTitle] = useState(() => editingKeep?.memoryTitle || suggestedTitle);
  const [pageNote, setPageNote] = useState(() => sourceKeep?.note || '');
  const [showDateStamp, setShowDateStamp] = useState(sourceKeep?.showDateStamp ?? true);
  const pageDate = editingKeep?.createdAt ? displayDate(editingKeep.createdAt) : printedDate();
  const named = memoryTitle.trim().length > 0;
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(true);
  const [shareFormat, setShareFormat] = useState<ShareFormat>('page');
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [carouselSlides, setCarouselSlides] = useState<string[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const [keptImageUrl, setKeptImageUrl] = useState<string | null>(null);
  const [keptTitle, setKeptTitle] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [albumCount, setAlbumCount] = useState(0);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [modalImageUrls, setModalImageUrls] = useState<string[]>([]);
  const [modalFilename, setModalFilename] = useState('kept.jpg');
  const [modalBlob, setModalBlob] = useState<Blob | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const styledPhotos = useMemo(
    () => photos.map((photo) => ({ ...photo, filterId: lookId, filterIntensity: 85 })),
    [photos, lookId]
  );

  const frameConfig = useMemo(
    () => buildPageConfig(layoutId, memoryTitle.trim() || 'Untitled page', showDateStamp, editingKeep?.createdAt, pageNote),
    [layoutId, memoryTitle, showDateStamp, editingKeep?.createdAt, pageNote]
  );

  const lookName = `${getFilter(lookId).name} · ${pageStyleName(layoutId)}`;
  const shareMeta = { title: memoryTitle, subtitle: lookName, productName: 'Kept' };
  const activePreviewUrl = shareFormat === 'page' ? previewUrl : sharePreviewUrl || previewUrl;

  useEffect(() => {
    countKeeps().then(setAlbumCount).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsRendering(true);
    renderCompositionToCanvas(styledPhotos, frameConfig, [], [])
      .then((canvas) => {
        if (!cancelled) setPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
      })
      .catch((error) => console.error('Error rendering page', error))
      .finally(() => {
        if (!cancelled) setIsRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [styledPhotos, frameConfig]);

  useEffect(() => {
    if (shareFormat === 'page') {
      setSharePreviewUrl(null);
      setCarouselSlides([]);
      return;
    }
    let cancelled = false;
    const renderShare = async () => {
      try {
        if (shareFormat === 'carousel') {
          const slides = await renderCarouselSlides(styledPhotos, shareMeta);
          if (!cancelled) {
            const urls = slides.map((slide) => slide.toDataURL('image/jpeg', 0.9));
            setCarouselSlides(urls);
            setCarouselIndex(0);
            setSharePreviewUrl(urls[0] || null);
          }
          return;
        }
        const canvas = await renderShareFormat(shareFormat, styledPhotos, frameConfig, [], [], [], shareMeta);
        if (!cancelled) {
          setCarouselSlides([]);
          setSharePreviewUrl(canvas.toDataURL('image/jpeg', 0.9));
        }
      } catch (error) {
        console.error('Error rendering share format', error);
      }
    };
    renderShare();
    return () => {
      cancelled = true;
    };
  }, [shareFormat, styledPhotos, frameConfig, memoryTitle]);

  const updateCrop = (index: number, crop: PhotoCrop | undefined) => {
    onUpdatePhotos(photos.map((photo, idx) => (idx === index ? { ...photo, crop } : photo)));
  };

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleKeep = async () => {
    if (!named) {
      showNotice('Name this page before keeping it.');
      return;
    }
    try {
      let dataUrl = previewUrl;
      if (!dataUrl) {
        const canvas = await renderCompositionToCanvas(styledPhotos, frameConfig, [], []);
        dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      }
      if (!editingKeep && albumCount >= MAX_KEEPS) {
        showNotice(`This album holds ${MAX_KEEPS} pages. Save a copy, then remove a page before keeping another.`);
        return;
      }
      await saveKeep({
        id: editingKeep?.id,
        createdAt: editingKeep?.createdAt,
        memoryTitle: memoryTitle.trim(),
        lookName,
        imageDataUrl: dataUrl,
        photos: photos.map((photo) => ({ ...photo, motionFrames: undefined })),
        lookId,
        layoutId,
        showDateStamp,
        note: pageNote.trim(),
        backNote: duplicatingKeep?.backNote,
        voiceDataUrl: duplicatingKeep?.voiceDataUrl,
        voiceMime: duplicatingKeep?.voiceMime,
      });
      setSaved(true);
      setKeptImageUrl(dataUrl);
      setKeptTitle(memoryTitle.trim());
      if (!editingKeep) setAlbumCount((count) => Math.min(MAX_KEEPS, count + 1));
    } catch (error) {
      console.error('Failed to save keep', error);
      showNotice(error instanceof AlbumFullError ? error.message : 'Could not keep this page.');
    }
  };

  const handleDownload = async () => {
    setIsRendering(true);
    try {
      if (shareFormat === 'carousel') {
        const slides = await renderCarouselSlides(styledPhotos, shareMeta);
        const items = await Promise.all(
          slides.map(async (slide, idx) => ({
            blob: await canvasToBlob(slide, 'image/jpeg', 0.92),
            filename: `kept-carousel-${idx + 1}.jpg`,
            dataUrl: slide.toDataURL('image/jpeg', 0.92),
          }))
        );
        const multi = await saveOrDownloadMultipleImages({ items, title: 'Kept carousel' });
        if (multi.success) showNotice(multi.message || 'Carousel is ready.');
        return;
      }

      const canvas = await renderShareFormat(shareFormat, styledPhotos, frameConfig, [], [], [], shareMeta);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.95);
      const filename = `kept-${shareFormat}.jpg`;
      const result = await saveOrDownloadImage({
        blob,
        dataUrl,
        filename,
        title: memoryTitle,
        text: 'Kept',
        onOpenFallbackModal: (url, name) => {
          setModalImageUrl(url);
          setModalImageUrls([]);
          setModalFilename(name);
          setModalBlob(blob);
          setSaveModalOpen(true);
        },
      });
      if (result.success && result.action !== 'modal') {
        showNotice(result.message || (isIOS() ? 'Saved to Photos.' : 'Downloaded.'));
      }
    } catch (error) {
      console.error('Download error', error);
    } finally {
      setIsRendering(false);
    }
  };

  if (saved && keptImageUrl && onOpenKeeps) {
    return <KeptPageConfirm imageUrl={keptImageUrl} title={keptTitle || memoryTitle.trim() || 'Untitled page'} onOpenAlbum={onOpenKeeps} />;
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 sm:py-6 pb-28 lg:pb-6 flex flex-col gap-2 sm:gap-4">
      <div className="flex items-center justify-between gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#2A2422]">
            {editingKeep ? 'Reprint page' : duplicatingKeep ? 'Copy this page' : 'New page'}
          </h1>
          <p className="text-sm text-[#6F6560] mt-1 hidden sm:block">
            {editingKeep
              ? 'Change the look or page, then keep it again.'
              : duplicatingKeep
                ? 'Name this copy, then keep it. The original page stays as it is.'
                : 'Name the page, choose a look, then keep it.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onOpenSpatial && (
            <button type="button" onClick={onOpenSpatial} className="btn-secondary whitespace-nowrap">
              See in 3D
            </button>
          )}
          <button type="button" onClick={onRetake} className="btn-secondary whitespace-nowrap">
            {duplicatingKeep ? 'Album' : 'Retake'}
          </button>
        </div>
      </div>

      {albumCount >= MAX_KEEPS - 8 && (
        <p className="text-sm text-[#9C3D3D] card-paper px-4 py-3">
          {albumCount >= MAX_KEEPS
            ? `This album holds ${MAX_KEEPS} pages. Keep a copy, then remove a page before keeping another. Pages already kept stay on this device.`
            : `${MAX_KEEPS - albumCount} ${MAX_KEEPS - albumCount === 1 ? 'place' : 'places'} left in this album. Pages live only on this device. Keep a copy before it fills.`}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-start">
        <div className="lg:col-span-6 xl:col-span-7 sticky top-[4.35rem] z-20 lg:top-[4.8rem] bg-[#F6F1EA] pb-1 flex flex-col items-center">
          <div
            className={`relative w-full lg:max-w-[420px] bg-[#EFE6DC] p-2 rounded-[14px] border border-[#2A2422]/10 shadow-paper flex items-center justify-center min-h-[42dvh] lg:min-h-[120px] ${
              shareFormat === 'page' ? 'cursor-grab active:cursor-grabbing touch-none' : ''
            }`}
            onPointerDown={(e) => {
              if (shareFormat !== 'page') return;
              dragRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (shareFormat !== 'page' || !dragRef.current) return;
              const dx = e.clientX - dragRef.current.x;
              const dy = e.clientY - dragRef.current.y;
              dragRef.current = { x: e.clientX, y: e.clientY };
              const photo = photos[adjustIndex];
              if (!photo) return;
              updateCrop(adjustIndex, cropFromDrag(photo.crop, dx, dy, e.currentTarget.clientWidth, e.currentTarget.clientHeight));
            }}
            onPointerUp={() => {
              dragRef.current = null;
            }}
          >
            {isRendering && !activePreviewUrl ? (
              <p className="font-serif text-xl text-[#2A2422] py-16">Making your page…</p>
            ) : shareFormat === 'carousel' && carouselSlides.length > 0 ? (
              <CarouselPreview slides={carouselSlides} index={carouselIndex} onIndexChange={setCarouselIndex} />
            ) : activePreviewUrl ? (
              <img
                src={activePreviewUrl}
                alt={lookName}
                className={`w-full h-auto object-contain rounded-[10px] ${
                  shareFormat === 'story' || shareFormat === 'lockscreen'
                    ? 'max-h-[46dvh] lg:max-h-[calc(100vh-220px)]'
                    : 'max-h-[46dvh] lg:max-h-[calc(100vh-220px)]'
                }`}
              />
            ) : null}
          </div>
          <p className="text-xs text-[#6F6560] mt-2">{shareFormat === 'page' ? lookName : SHARE_LABEL(shareFormat)}</p>
        </div>

        <div className="lg:col-span-6 xl:col-span-5 flex flex-col gap-3">
          <div className="card-paper p-3 space-y-3">
            <div className="grid grid-cols-4 gap-1.5">
              {([
                { id: 'look', label: 'Look' },
                { id: 'page', label: 'Page' },
                { id: 'adjust', label: 'Adjust' },
                { id: 'share', label: 'Share' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudioTab(tab.id)}
                  className={`chip ${studioTab === tab.id ? 'chip-active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {studioTab === 'look' && (
              <div className="grid grid-cols-2 gap-2 max-h-[28dvh] lg:max-h-none overflow-y-auto pr-0.5">
                {CURATED_LOOKS.map((look) => (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => {
                      setLookId(look.id);
                      setShareFormat('page');
                    }}
                    className={`text-left p-2.5 rounded-[12px] border cursor-pointer ${
                      lookId === look.id ? 'border-[#2A2422] bg-[#EFE6DC]' : 'border-[#2A2422]/10 bg-[#FFFCF8]'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-[#2A2422]">{look.name}</span>
                    <span className="hidden lg:block text-[11px] text-[#6F6560] mt-1 leading-snug">{look.description}</span>
                  </button>
                ))}
              </div>
            )}

            {studioTab === 'page' && (
              <div className="grid grid-cols-2 gap-2 max-h-[28dvh] lg:max-h-none overflow-y-auto pr-0.5">
                {FRAME_CATALOG.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => {
                      setLayoutId(frame.id);
                      setShareFormat('page');
                    }}
                    className={`text-left p-2.5 rounded-[12px] border cursor-pointer ${
                      layoutId === frame.id ? 'border-[#2A2422] bg-[#EFE6DC]' : 'border-[#2A2422]/10 bg-[#FFFCF8]'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-[#2A2422]">{frame.name}</span>
                    <span className="hidden lg:block text-[11px] text-[#6F6560] mt-1 leading-snug">{frame.desc}</span>
                  </button>
                ))}
              </div>
            )}

            {studioTab === 'adjust' && (
              <PhotoFrameAdjust
                photos={styledPhotos}
                selectedIndex={adjustIndex}
                onSelectIndex={setAdjustIndex}
                onChangeCrop={updateCrop}
              />
            )}

            {studioTab === 'share' && (
              <div className="space-y-3">
                <ShareFormatPicker value={shareFormat} onChange={setShareFormat} />
                <ShareCaptionBar title={memoryTitle} format={shareFormat} productName="Kept" />
                <button type="button" onClick={handleDownload} disabled={isRendering} className="btn-secondary w-full">
                  {shareFormat === 'page'
                    ? isIOS()
                      ? 'Save to Photos'
                      : 'Download'
                    : isIOS()
                      ? `Save ${SHARE_LABEL(shareFormat)}`
                      : `Download ${SHARE_LABEL(shareFormat)}`}
                </button>
              </div>
            )}
          </div>

          <div className="card-paper p-3 sm:p-4 space-y-2">
            <label className="text-sm text-[#6F6560]" htmlFor="page-name">
              Name this page
            </label>
            <input
              id="page-name"
              type="text"
              value={memoryTitle}
              onChange={(e) => setMemoryTitle(e.target.value)}
              placeholder="Window light, Maya’s visit…"
              className="w-full px-3 py-2 font-serif text-xl rounded-[12px] border border-[#2A2422]/10 bg-[#F6F1EA] focus:outline-none"
            />
            <p className="text-xs text-[#6F6560]">{pageDate}</p>
            <label className="text-sm text-[#6F6560]" htmlFor="page-note">
              A short note
            </label>
            <textarea
              id="page-note"
              value={pageNote}
              onChange={(e) => setPageNote(e.target.value.slice(0, 140))}
              rows={2}
              placeholder="Kept on this device. Printed on Journal page."
              className="w-full px-3 py-2 text-sm rounded-[12px] border border-[#2A2422]/10 bg-[#F6F1EA] focus:outline-none resize-none"
            />
            <button
              type="button"
              onClick={() => setShowDateStamp((v) => !v)}
              className={`chip ${showDateStamp ? 'chip-active' : ''}`}
            >
              {showDateStamp ? 'Date on' : 'Date off'}
            </button>
          </div>

          <div className="hidden lg:block card-paper p-4 space-y-2">
            <button type="button" onClick={handleKeep} disabled={isRendering || !named} className="btn-primary w-full">
              {saved ? 'Kept in album' : 'Keep in album'}
            </button>
            {saved && onOpenKeeps && (
              <button type="button" onClick={onOpenKeeps} className="btn-secondary w-full">
                Open album
              </button>
            )}
            {notice && <p className="text-center text-sm text-[#6F6560]">{notice}</p>}
          </div>
        </div>
      </div>

      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F6F1EA]/95 border-t border-[#2A2422]/10 px-4 py-3">
        <button type="button" onClick={handleKeep} disabled={isRendering || !named} className="btn-primary w-full">
          {saved ? 'Kept in album' : 'Keep in album'}
        </button>
        {saved && onOpenKeeps && (
          <button type="button" onClick={onOpenKeeps} className="btn-secondary w-full mt-2">
            Open album
          </button>
        )}
        {notice && <p className="text-center text-sm text-[#6F6560] mt-2">{notice}</p>}
      </div>

      <SaveToPhotosModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        imageUrl={modalImageUrl}
        imageUrls={modalImageUrls}
        filename={modalFilename}
        onDirectDownload={() => {
          if (modalBlob) triggerBlobDownload(modalBlob, modalFilename);
        }}
      />
    </div>
  );
};
