import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keep, bookOrder, featuredKeep } from '../utils/keeps';
import { displayDate } from '../utils/memoryTitle';

interface AlbumBookProps {
  keeps: Keep[];
  albumName: string;
  onBack: () => void;
  onAskActions: (keep: Keep) => void;
  notice?: string | null;
}

export const AlbumBook: React.FC<AlbumBookProps> = ({ keeps, albumName, onBack, onAskActions, notice = null }) => {
  const pages = useMemo(() => bookOrder(keeps), [keeps]);
  const featured = useMemo(() => featuredKeep(keeps), [keeps]);
  const [index, setIndex] = useState(-1);
  const dragRef = useRef<{ x: number } | null>(null);

  const lastIndex = pages.length - 1;
  const current = index >= 0 ? pages[index] : null;

  const go = (next: number) => {
    setIndex(Math.max(-1, Math.min(lastIndex, next)));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(index + 1);
      if (event.key === 'ArrowLeft') go(index - 1);
      if (event.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, lastIndex, onBack]);

  return (
    <div className="fixed inset-0 z-[55] bg-[#F6F1EA] flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#2A2422]/10">
        <button type="button" onClick={onBack} className="btn-secondary text-sm">
          Back to album
        </button>
        <p className="text-xs text-[#6F6560]">
          {index < 0 ? 'Cover' : `${index + 1} / ${pages.length}`}
        </p>
        {current ? (
          <button type="button" onClick={() => onAskActions(current)} className="btn-text text-sm">
            Page actions
          </button>
        ) : (
          <span className="w-[88px]" />
        )}
      </div>
      {notice && (
        <p className="px-4 py-2 text-center text-sm text-[#2A2422] bg-[#E7C8C4]/70">{notice}</p>
      )}

      <div
        className="flex-1 min-h-0 flex flex-col items-center justify-center px-4 py-4 touch-pan-y"
        onPointerDown={(event) => {
          dragRef.current = { x: event.clientX };
        }}
        onPointerUp={(event) => {
          const drag = dragRef.current;
          dragRef.current = null;
          if (!drag) return;
          const dx = event.clientX - drag.x;
          if (dx < -48) go(index + 1);
          else if (dx > 48) go(index - 1);
        }}
      >
        {index < 0 ? (
          <div className="w-full max-w-md flex flex-col items-center gap-4 text-center">
            <p className="text-xs tracking-[0.18em] uppercase text-[#6F6560]">Album</p>
            <h2 className="font-serif text-4xl sm:text-5xl text-[#2A2422] break-words">
              {albumName || 'Album'}
            </h2>
            {featured && (
              <img
                src={featured.imageDataUrl}
                alt={featured.memoryTitle}
                className="w-auto max-w-[min(88vw,340px)] max-h-[58dvh] sm:max-w-[min(72vw,280px)] sm:max-h-[46vh] object-contain rounded-[12px] bg-[#F6F1EA] shadow-paper"
              />
            )}
            {featured && (
              <p className="text-sm text-[#6F6560]">
                {featured.pinned ? 'Kept in front' : 'Newest page'} · {featured.memoryTitle}
              </p>
            )}
            <p className="text-sm text-[#6F6560]">Turn the page to begin.</p>
          </div>
        ) : current ? (
          <div className="w-full max-w-lg flex flex-col items-center gap-3">
            <img
              src={current.imageDataUrl}
              alt={current.memoryTitle}
              className="w-auto max-w-full max-h-[68dvh] sm:max-h-[62vh] object-contain rounded-[12px] bg-[#F6F1EA] shadow-paper"
            />
            <p className="font-serif text-2xl text-[#2A2422] text-center break-words">{current.memoryTitle}</p>
            <p className="text-xs text-[#6F6560]">{displayDate(current.createdAt)}</p>
            {current.note ? (
              <p className="text-sm text-[#2A2422] text-center max-w-md">{current.note}</p>
            ) : (
              <p className="text-sm text-[#6F6560] text-center">No short note on this page.</p>
            )}
          </div>
        ) : null}
      </div>

      <div className="px-4 py-3 border-t border-[#2A2422]/10 flex items-center justify-between gap-2">
        <button type="button" onClick={() => go(index - 1)} disabled={index < 0} className="btn-secondary text-sm">
          Previous
        </button>
        <p className="text-[11px] text-[#6F6560] text-center">Swipe or drag to turn</p>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index >= lastIndex}
          className="btn-secondary text-sm"
        >
          Next
        </button>
      </div>
    </div>
  );
};
