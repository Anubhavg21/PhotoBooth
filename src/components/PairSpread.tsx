import React from 'react';
import { Keep } from '../utils/keeps';
import { displayDate } from '../utils/memoryTitle';

interface PairSpreadProps {
  first: Keep;
  second: Keep;
  onBack: () => void;
  onUnpair: () => void;
  onOpenPage: (keep: Keep) => void;
  notice?: string | null;
}

export const PairSpread: React.FC<PairSpreadProps> = ({ first, second, onBack, onUnpair, onOpenPage, notice = null }) => {
  const pages = [first, second].sort((a, b) => a.createdAt - b.createdAt);

  return (
    <div className="fixed inset-0 z-[55] bg-[#F6F1EA] overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col gap-4 min-h-full">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="btn-secondary text-sm">
            Back to album
          </button>
          <p className="font-serif text-xl text-[#2A2422]">One memory</p>
          <button type="button" onClick={onUnpair} className="btn-text text-sm">
            Unpair
          </button>
        </div>
        {notice && (
          <p className="text-center text-sm text-[#2A2422] bg-[#E7C8C4]/70 py-2 px-3 rounded-[12px]">{notice}</p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 flex-1 items-start">
          {pages.map((keep) => (
            <button
              key={keep.id}
              type="button"
              onClick={() => onOpenPage(keep)}
              className="card-paper p-3 flex flex-col gap-2 text-left cursor-pointer"
            >
              <img
                src={keep.imageDataUrl}
                alt={keep.memoryTitle}
                className="w-full max-h-[58vh] object-contain rounded-[12px] bg-white"
              />
              <p className="font-serif text-xl text-[#2A2422] break-words">{keep.memoryTitle}</p>
              <p className="text-xs text-[#6F6560]">{displayDate(keep.createdAt)}</p>
              {keep.note && <p className="text-sm text-[#2A2422]">{keep.note}</p>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
