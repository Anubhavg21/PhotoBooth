import React, { useEffect, useState } from 'react';
import { Keep, listKeeps, livingKeeps } from '../utils/keeps';
import { renderRecapFromPages } from '../utils/shareKit';
import { canvasToBlob, isIOS, saveOrDownloadImage } from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';
import { displayDate, pageClock } from '../utils/memoryTitle';

interface RecapScreenProps {
  onBack: () => void;
  onNeedPages: () => void;
  initialIds?: string[];
}

export const RecapScreen: React.FC<RecapScreenProps> = ({ onBack, onNeedPages, initialIds = [] }) => {
  const [keeps, setKeeps] = useState<Keep[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialIds);
  const [format, setFormat] = useState<'story' | 'dump'>('story');
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);

  useEffect(() => {
    listKeeps().then((next) => setKeeps(livingKeeps(next)));
  }, []);

  const selected = keeps.filter((keep) => selectedIds.includes(keep.id));
  const recapTitle = initialIds.length >= 3 ? 'This week' : 'Kept pages';

  const toggle = (id: string) => {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 6) return current;
      return [...current, id];
    });
  };

  useEffect(() => {
    if (selected.length < 3) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setBusy(true);
    renderRecapFromPages(selected, format, recapTitle)
      .then((canvas) => {
        if (!cancelled) setPreview(canvas.toDataURL('image/jpeg', 0.9));
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedIds.join('|'), format, keeps, recapTitle]);

  const handleDownload = async () => {
    if (selected.length < 3) return;
    const canvas = await renderRecapFromPages(selected, format, recapTitle);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    const result = await saveOrDownloadImage({
      blob,
      dataUrl,
      filename: `kept-recap.jpg`,
      title: 'Recap',
      text: 'Kept',
      onOpenFallbackModal: (url) => {
        setModalImageUrl(url);
        setSaveModalOpen(true);
      },
    });
    if (result.success && result.action !== 'modal') {
      setNotice(result.message || (isIOS() ? 'Saved to Photos.' : 'Downloaded.'));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 sm:py-7 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl text-[#2A2422]">
            {initialIds.length >= 3 ? 'This week' : 'Make a recap'}
          </h1>
          <p className="text-sm text-[#6F6560] mt-1">
            {initialIds.length >= 3
              ? 'These are the pages kept this week. You can change the selection.'
              : 'Pick 3 to 6 pages you already kept.'}
          </p>
        </div>
      </div>

      {keeps.length < 3 ? (
        <div className="card-paper p-8 text-center flex flex-col items-center gap-3">
          <p className="text-sm text-[#6F6560]">Keep at least 3 pages, then a recap can be made from them.</p>
          <button type="button" onClick={onNeedPages} className="btn-primary">
            New page
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {keeps.map((keep) => {
              const active = selectedIds.includes(keep.id);
              return (
                <button
                  key={keep.id}
                  type="button"
                  onClick={() => toggle(keep.id)}
                  className={`text-left rounded-[12px] overflow-hidden border cursor-pointer ${
                    active ? 'border-[#2A2422]' : 'border-[#2A2422]/10'
                  }`}
                >
                  <img src={keep.imageDataUrl} alt="" className="w-full aspect-[4/5] object-cover bg-[#E8DDD4]" />
                  <div className="p-2 bg-[#FFFCF8]">
                    <p className="text-xs font-serif leading-snug break-words">{keep.memoryTitle}</p>
                    <p className="text-[11px] text-[#6F6560] mt-0.5">
                      {displayDate(keep.createdAt)} · {pageClock(keep.createdAt)}
                    </p>
                    <p className="text-[11px] text-[#6F6560]">{keep.lookName}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={() => setFormat('story')} className={`chip ${format === 'story' ? 'chip-active' : ''}`}>
              Story
            </button>
            <button type="button" onClick={() => setFormat('dump')} className={`chip ${format === 'dump' ? 'chip-active' : ''}`}>
              Photo dump
            </button>
          </div>

          <div className="card-paper p-4 flex flex-col items-center gap-3">
            {busy && <p className="text-sm text-[#6F6560]">Making the recap…</p>}
            {preview ? (
              <img src={preview} alt="Recap preview" className="w-full max-w-sm rounded-[12px]" />
            ) : (
              <p className="text-sm text-[#6F6560] py-10">Select 3 to 6 pages to preview the recap.</p>
            )}
            <button type="button" onClick={handleDownload} disabled={selected.length < 3} className="btn-primary w-full sm:w-auto">
              {isIOS() ? 'Save recap' : 'Download recap'}
            </button>
            {notice && <p className="text-sm text-[#6F6560]">{notice}</p>}
          </div>
        </>
      )}

      <SaveToPhotosModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        imageUrl={modalImageUrl}
        filename="kept-recap.jpg"
      />
    </div>
  );
};
