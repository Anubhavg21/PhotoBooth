import React, { useMemo, useState } from 'react';
import { Keep } from '../utils/keeps';
import { displayDate, monthKey, monthLabel } from '../utils/memoryTitle';
import { canvasToBlob, triggerBlobDownload } from '../utils/downloadHelper';
import { renderMonthAlbum } from '../utils/monthAlbum';

interface MonthAlbumProps {
  keeps: Keep[];
  initialMonthKey: string;
  onBack: () => void;
  onOpenPage: (keep: Keep) => void;
}

export function defaultMonthKey(keeps: Keep[], now = new Date()): string | null {
  if (keeps.length === 0) return null;
  const current = monthKey(now.getTime());
  if (keeps.some((keep) => monthKey(keep.createdAt) === current)) return current;
  const latest = [...keeps].sort((a, b) => b.createdAt - a.createdAt)[0];
  return latest ? monthKey(latest.createdAt) : null;
}

export const MonthAlbum: React.FC<MonthAlbumProps> = ({ keeps, initialMonthKey, onBack, onOpenPage }) => {
  const months = useMemo(() => {
    const map = new Map<string, Keep[]>();
    [...keeps]
      .sort((a, b) => a.createdAt - b.createdAt)
      .forEach((keep) => {
        const key = monthKey(keep.createdAt);
        const list = map.get(key) || [];
        list.push(keep);
        map.set(key, list);
      });
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [keeps]);

  const [activeKey, setActiveKey] = useState(initialMonthKey);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const pages = months.find(([key]) => key === activeKey)?.[1] || [];
  const heading = pages[0] ? monthLabel(pages[0].createdAt) : 'This month';

  const handlePrint = async () => {
    if (pages.length === 0) {
      setNotice('Keep a page in that month first.');
      return;
    }
    setBusy(true);
    try {
      const sheets = await renderMonthAlbum(keeps, activeKey);
      for (let i = 0; i < sheets.length; i++) {
        const blob = await canvasToBlob(sheets[i], 'image/jpeg', 0.92);
        triggerBlobDownload(blob, `kept-month-${activeKey}-${i + 1}.jpg`);
      }
      setNotice('Month album downloaded. Print those pages if you want a paper copy.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not print that month.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[55] bg-[#F6F1EA] overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-5 flex flex-col gap-5 text-[#2A2422]">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="btn-secondary text-sm">
            Back to album
          </button>
          <button type="button" onClick={() => handlePrint().catch(() => undefined)} disabled={busy} className="btn-secondary text-sm">
            {busy ? 'Printing…' : 'Print this month'}
          </button>
        </div>

        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#6F6560]">This month</p>
          <h2 className="font-serif text-4xl sm:text-5xl text-[#2A2422] mt-1">{heading}</h2>
          <p className="text-sm text-[#6F6560] mt-2">
            {pages.length} {pages.length === 1 ? 'page' : 'pages'} kept. Open a print to see it larger.
          </p>
        </div>

        {months.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap">
            {months.map(([key, monthPages]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveKey(key)}
                className={`chip ${activeKey === key ? 'chip-active' : ''}`}
              >
                {monthLabel(monthPages[0].createdAt)}
              </button>
            ))}
          </div>
        )}

        {notice && <p className="text-sm text-[#2A2422] bg-[#E7C8C4]/50 py-2 px-3 rounded-[12px] text-center">{notice}</p>}

        {pages.length === 0 ? (
          <p className="card-paper p-8 text-center text-sm text-[#6F6560]">No pages kept in this month yet.</p>
        ) : (
          <div className="flex flex-col gap-8 pb-10">
            {pages.map((keep) => (
              <button
                key={keep.id}
                type="button"
                onClick={() => onOpenPage(keep)}
                className="text-left cursor-pointer"
              >
                <img
                  src={keep.imageDataUrl}
                  alt={keep.memoryTitle}
                  className="w-full max-h-[78dvh] object-contain rounded-[14px] bg-[#EFE6DC] shadow-paper border border-[#2A2422]/10"
                />
                <p className="font-serif text-2xl sm:text-3xl text-[#2A2422] mt-3 break-words">{keep.memoryTitle}</p>
                <p className="text-sm text-[#6F6560] mt-1">{displayDate(keep.createdAt)}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
