import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Keep, keepsInYear } from '../utils/keeps';
import { displayDate, monthKey, monthLabel } from '../utils/memoryTitle';
import { canvasToBlob, triggerBlobDownload } from '../utils/downloadHelper';
import { renderYearAlbum } from '../utils/yearAlbum';

interface YearBookProps {
  keeps: Keep[];
  year: number;
  onBack: () => void;
}

type Leaf =
  | { kind: 'cover' }
  | { kind: 'month'; key: string; label: string; count: number }
  | { kind: 'page'; keep: Keep };

export const YearBook: React.FC<YearBookProps> = ({ keeps, year, onBack }) => {
  const pages = useMemo(() => keepsInYear(keeps, year), [keeps, year]);
  const leaves = useMemo(() => {
    const next: Leaf[] = [{ kind: 'cover' }];
    const groups = new Map<string, Keep[]>();
    pages.forEach((keep) => {
      const key = monthKey(keep.createdAt);
      const list = groups.get(key) || [];
      list.push(keep);
      groups.set(key, list);
    });
    groups.forEach((monthPages, key) => {
      next.push({
        kind: 'month',
        key,
        label: monthLabel(monthPages[0].createdAt),
        count: monthPages.length,
      });
      monthPages.forEach((keep) => next.push({ kind: 'page', keep }));
    });
    return next;
  }, [pages]);

  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const dragRef = useRef<{ x: number } | null>(null);
  const leaf = leaves[index];

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(leaves.length - 1, next)));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(index + 1);
      if (event.key === 'ArrowLeft') go(index - 1);
      if (event.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, leaves.length, onBack]);

  const handlePrint = async () => {
    setBusy(true);
    try {
      const sheets = await renderYearAlbum(keeps, year);
      for (let i = 0; i < sheets.length; i++) {
        const blob = await canvasToBlob(sheets[i], 'image/jpeg', 0.92);
        triggerBlobDownload(blob, `kept-year-${year}-${i + 1}.jpg`);
      }
      setNotice('Year book downloaded. Print those pages if you want a paper copy.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not print that year.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[55] bg-[#F6F1EA] flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#2A2422]/10">
        <button type="button" onClick={onBack} className="btn-secondary text-sm">
          Back to album
        </button>
        <p className="text-xs text-[#6F6560]">
          {year} · {index + 1} / {leaves.length}
        </p>
        <button type="button" onClick={handlePrint} disabled={busy} className="btn-text text-sm">
          {busy ? 'Printing…' : 'Print this year'}
        </button>
      </div>

      {notice && <p className="px-4 py-2 text-center text-sm text-[#2A2422] bg-[#E7C8C4]/50">{notice}</p>}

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
        {leaf?.kind === 'cover' && (
          <div className="w-full max-w-md flex flex-col items-center gap-4 text-center">
            <p className="text-xs tracking-[0.18em] uppercase text-[#6F6560]">A year, bound</p>
            <h2 className="font-serif text-5xl text-[#2A2422]">{year}</h2>
            <p className="text-sm text-[#6F6560]">
              {pages.length} {pages.length === 1 ? 'page' : 'pages'} kept, grouped by month.
            </p>
          </div>
        )}
        {leaf?.kind === 'month' && (
          <div className="w-full max-w-md flex flex-col items-center gap-3 text-center">
            <p className="text-xs tracking-[0.18em] uppercase text-[#6F6560]">{year}</p>
            <h2 className="font-serif text-4xl text-[#2A2422]">{leaf.label}</h2>
            <p className="text-sm text-[#6F6560]">
              {leaf.count} {leaf.count === 1 ? 'page' : 'pages'}
            </p>
          </div>
        )}
        {leaf?.kind === 'page' && (
          <div className="w-full max-w-lg flex flex-col items-center gap-3">
            <img
              src={leaf.keep.imageDataUrl}
              alt={leaf.keep.memoryTitle}
              className="w-auto max-w-full max-h-[62vh] object-contain rounded-[12px] bg-[#F6F1EA] shadow-paper"
            />
            <p className="font-serif text-2xl text-[#2A2422] text-center break-words">{leaf.keep.memoryTitle}</p>
            <p className="text-xs text-[#6F6560]">{displayDate(leaf.keep.createdAt)}</p>
            {leaf.keep.note && <p className="text-sm text-[#2A2422] text-center max-w-md">{leaf.keep.note}</p>}
          </div>
        )}
      </div>

      <div className="px-4 py-3 border-t border-[#2A2422]/10 flex items-center justify-between gap-2">
        <button type="button" onClick={() => go(index - 1)} disabled={index <= 0} className="btn-secondary text-sm">
          Previous
        </button>
        <p className="text-[11px] text-[#6F6560] text-center">Swipe or drag to turn</p>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index >= leaves.length - 1}
          className="btn-secondary text-sm"
        >
          Next
        </button>
      </div>
    </div>
  );
};
