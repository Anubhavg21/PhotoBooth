import React, { useEffect, useState } from 'react';
import { Camera, Download, Trash2, X } from 'lucide-react';
import { Keep, deleteKeep, listKeeps } from '../utils/keeps';
import { isIOS, saveOrDownloadImage } from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';

interface KeepsScreenProps {
  onStartBooth: () => void;
}

function formatKeptWhen(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export const KeepsScreen: React.FC<KeepsScreenProps> = ({ onStartBooth }) => {
  const [keeps, setKeeps] = useState<Keep[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Keep | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [modalFilename, setModalFilename] = useState('click-and-keep.jpg');

  const refresh = async () => {
    const next = await listKeeps();
    setKeeps(next);
    setSelected((current) => (current ? next.find((keep) => keep.id === current.id) || null : null));
  };

  useEffect(() => {
    let cancelled = false;
    listKeeps()
      .then((next) => {
        if (!cancelled) setKeeps(next);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const handleDownload = async (keep: Keep) => {
    const response = await fetch(keep.imageDataUrl);
    const blob = await response.blob();
    const filename = `click-and-keep-${keep.id.slice(-6)}.jpg`;
    const result = await saveOrDownloadImage({
      blob,
      dataUrl: keep.imageDataUrl,
      filename,
      title: keep.memoryTitle,
      text: `${keep.lookName} · Click & Keep`,
      onOpenFallbackModal: (url, name) => {
        setModalImageUrl(url);
        setModalFilename(name);
        setSaveModalOpen(true);
      },
    });
    if (result.success && result.action !== 'modal') {
      showNotice(result.message || (isIOS() ? 'Saved to Photos.' : 'Downloaded.'));
    }
  };

  const handleDelete = async (keep: Keep) => {
    await deleteKeep(keep.id);
    if (selected?.id === keep.id) setSelected(null);
    await refresh();
    showNotice('Let that one go.');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6 flex flex-col gap-5 text-[#FAFAFA]">
      <div className="glass-panel p-4 sm:p-5 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              Spatial Keeps
            </h2>
            {keeps.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-400/15 border border-cyan-400/30 text-cyan-300">
                {keeps.length} saved
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 font-medium mt-0.5">
            Your private on-device vault of 3D snapshots and photo strips. Nothing leaves your device.
          </p>
        </div>
        <button
          onClick={onStartBooth}
          className="inline-flex items-center justify-center gap-2 bg-cyan-300 hover:bg-cyan-200 text-[#09090B] font-extrabold text-sm px-4 py-2.5 rounded-xl active:scale-95 transition-all cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>New 3D Shot</span>
        </button>
      </div>

      {notice && (
        <p className="text-center text-xs font-bold text-cyan-300 bg-cyan-400/10 py-2 px-3 rounded-xl border border-cyan-400/25">
          {notice}
        </p>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-white/15 border-t-cyan-300 animate-spin" />
          <p className="text-xs font-bold text-zinc-400">Opening your vault…</p>
        </div>
      ) : keeps.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 sm:p-10 text-center flex flex-col items-center gap-3">
          <p className="font-display text-2xl font-black text-white">Nothing tucked away yet</p>
          <p className="text-sm text-zinc-400 font-medium max-w-sm">
            Capture a 3D memory or photo strip, give it a name, and save it here privately.
          </p>
          <button
            onClick={onStartBooth}
            className="mt-2 inline-flex items-center gap-2 bg-white text-[#09090B] font-extrabold text-sm px-5 py-2.5 rounded-xl cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Launch 3D Camera
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
          {keeps.map((keep) => (
            <button
              key={keep.id}
              onClick={() => setSelected(keep)}
              className="group text-left glass-panel p-2.5 rounded-2xl hover:border-cyan-300/60 hover:-translate-y-1 transition-all cursor-pointer"
            >
              <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-black/50 border border-white/10">
                <img src={keep.imageDataUrl} alt={keep.memoryTitle} className="w-full h-full object-cover object-top" />
                {keep.mood && (
                  <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 border border-white/15 flex items-center justify-center text-sm">
                    {keep.mood}
                  </span>
                )}
              </div>
              <p className="mt-2.5 px-1 font-display font-bold text-sm leading-tight text-white truncate">
                {keep.memoryTitle}
              </p>
              <p className="px-1 mt-1 text-[10px] font-bold uppercase tracking-wide text-zinc-500 truncate">
                {keep.lookName} · {formatKeptWhen(keep.createdAt)}
              </p>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto glass-panel rounded-3xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-black text-white leading-none">{selected.memoryTitle}</p>
                <p className="text-[11px] font-bold text-zinc-400 mt-1">
                  {selected.lookName} · {formatKeptWhen(selected.createdAt)}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="w-9 h-9 rounded-xl glass-pill text-white flex items-center justify-center cursor-pointer"
                aria-label="Close memory"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={selected.imageDataUrl}
              alt={selected.memoryTitle}
              className="w-full rounded-xl border border-white/15 bg-black"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleDownload(selected)}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-cyan-300 text-[#09090B] font-extrabold text-sm py-3 rounded-xl cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {isIOS() ? 'Save to Photos' : 'Download'}
              </button>
              <button
                onClick={() => handleDelete(selected)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl glass-pill text-rose-300 font-bold text-sm cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <SaveToPhotosModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        imageUrl={modalImageUrl}
        filename={modalFilename}
      />
    </div>
  );
};
