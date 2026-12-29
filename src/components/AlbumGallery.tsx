import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Keep } from '../utils/keeps';
import { displayDate, monthKey, monthLabel } from '../utils/memoryTitle';

function shelfMetrics(stageWidth: number) {
  const width = Math.max(stageWidth, 280);
  const compact = width < 420;
  const mid = width < 620;
  const card = compact ? 210 : mid ? 148 : 176;
  const sideHalf = card * 0.45;
  const frontHalf = card * 0.52;
  const half = width / 2 - 12;
  const minReveal = card * 0.56;
  const minGap = Math.ceil(minReveal + frontHalf - sideHalf);
  let maxDist = 2;
  let maxGap = Math.floor((half - sideHalf) / maxDist);
  if (maxGap < 48) {
    maxDist = 1;
    maxGap = Math.floor(half - sideHalf);
  }
  const preferred = Math.max(minGap, compact ? 58 : mid ? 88 : 114);
  const gap = Math.max(44, Math.min(preferred, maxGap));
  return { card, maxDist, gap };
}

interface AlbumGalleryProps {
  keeps: Keep[];
  view: '2d' | '3d';
  hideHint?: boolean;
  belowFeatured?: React.ReactNode;
  onOpen: (keep: Keep) => void;
}

export const AlbumGallery: React.FC<AlbumGalleryProps> = ({
  keeps,
  view,
  hideHint = false,
  belowFeatured,
  onOpen,
}) => {
  const [active, setActive] = useState(0);
  const [stretch, setStretch] = useState(0);
  const [stageWidth, setStageWidth] = useState(() =>
    typeof window === 'undefined' ? 360 : Math.max(280, Math.min(696, window.innerWidth - 48))
  );
  const dragRef = useRef<{ x: number } | null>(null);
  const movedRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const shelf = shelfMetrics(stageWidth);

  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(0, keeps.length - 1)));
  }, [keeps.length]);

  useLayoutEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const update = () => setStageWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const safeActive = Math.min(active, Math.max(0, keeps.length - 1));
  const current = keeps[safeActive];
  const cards = useMemo(() => keeps, [keeps]);

  const go = (next: number) => {
    setActive(Math.max(0, Math.min(keeps.length - 1, next)));
  };

  if (!current) return null;

  const months = useMemo(() => {
    const groups = new Map<string, Keep[]>();
    keeps.forEach((keep) => {
      const key = monthKey(keep.createdAt);
      const list = groups.get(key) || [];
      list.push(keep);
      groups.set(key, list);
    });
    return Array.from(groups.entries());
  }, [keeps]);

  return (
    <div className="flex flex-col md:flex-row gap-4 items-start">
      <div className="w-full lg:flex-1 min-w-0 flex flex-col gap-3 md:sticky md:top-[4.75rem] md:self-start">
        <div
          ref={stageRef}
          className={`album-stage relative overflow-hidden rounded-[14px] border border-[#2A2422]/10 touch-pan-y ${
            view === '3d' ? 'album-stage-shelf bg-[#E4D5C6]' : 'bg-[#EFE6DC]'
          }`}
          onPointerDown={(e) => {
            dragRef.current = { x: e.clientX };
            movedRef.current = false;
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            const dx = e.clientX - dragRef.current.x;
            if (Math.abs(dx) > 36) movedRef.current = true;
            setStretch(Math.max(-0.18, Math.min(0.18, dx / 420)));
          }}
          onPointerUp={(e) => {
            const drag = dragRef.current;
            dragRef.current = null;
            setStretch(0);
            if (!drag) return;
            const dx = e.clientX - drag.x;
            if (dx < -48) go(safeActive + 1);
            else if (dx > 48) go(safeActive - 1);
          }}
        >
          <div
            className={`relative flex items-center justify-center px-2 sm:px-4 ${
              view === '3d'
                ? 'h-[min(500px,68dvh)] sm:h-[min(460px,calc(100dvh-12rem))] pb-10'
                : 'h-[min(500px,64dvh)] sm:h-[min(520px,calc(100dvh-11rem))] pb-4'
            }`}
          >
            {view === '3d' && (
              <div className="absolute inset-x-8 bottom-10 h-8 rounded-[100%] bg-[#2A2422]/10 blur-[2px]" />
            )}
            {cards.map((keep, idx) => {
              const offset = idx - safeActive;
              const dist = Math.abs(offset);
              if (dist > (view === '3d' ? shelf.maxDist : 3)) return null;
              const isActive = offset === 0;
              const stretchX = isActive ? 1 + Math.abs(stretch) : 1;
              const stretchY = isActive ? 1 - Math.abs(stretch) * 0.35 : 1;
              const yaw = Math.max(-18, Math.min(18, offset * -11));
              const transform =
                view === '3d'
                  ? `translateX(${offset * shelf.gap}px) translateY(${isActive ? -14 : 8 + dist * 6}px) translateZ(${
                      isActive ? 52 : -18 - dist * 12
                    }px) rotateX(${isActive ? 6 : 10}deg) rotateY(${yaw}deg) scale(${
                      isActive ? 1 : 0.93 - dist * 0.02
                    }) scaleX(${stretchX}) scaleY(${stretchY})`
                  : `translateX(${offset * 18}px) translateY(${dist * 10}px) rotate(${
                      offset * 1.4
                    }deg) scale(${isActive ? 1 : 0.94 - dist * 0.03}) scaleX(${stretchX}) scaleY(${stretchY})`;

              return (
                <button
                  key={keep.id}
                  type="button"
                  onClick={() => {
                    if (movedRef.current) return;
                    if (isActive) onOpen(keep);
                    else go(idx);
                  }}
                  className={`album-card absolute bg-[#FFFCF8] p-2 rounded-[14px] border border-[#2A2422]/10 shadow-paper cursor-pointer ${
                    view === '3d' ? 'origin-bottom' : 'w-[min(86vw,360px)] sm:w-[min(42vw,340px)] lg:w-[380px]'
                  }`}
                  style={{
                    transform,
                    width: view === '3d' ? shelf.card : undefined,
                    zIndex: 20 - dist,
                    opacity: view === '2d' ? (dist > 2 ? 0 : 1) : 1,
                  }}
                >
                  <div className="relative aspect-[4/5] rounded-[10px] overflow-hidden bg-[#E8DDD4]">
                    <img src={keep.imageDataUrl} alt={keep.memoryTitle} className="w-full h-full object-cover object-top" />
                  </div>
                </button>
              );
            })}
          </div>
          {!hideHint && (
            <p className="px-3 pb-3 text-center text-[11px] leading-snug text-[#6F6560]">
              Swipe to browse · {safeActive + 1} / {keeps.length} · tap the front page to open
            </p>
          )}
        </div>
        <div className="px-1">
          <p className="font-serif text-2xl leading-snug text-[#2A2422] break-words">{current.memoryTitle}</p>
          <p className="text-sm text-[#6F6560] mt-1">
            {displayDate(current.createdAt)}
            {current.pinned ? ' · In front' : ''}
          </p>
        </div>
        {belowFeatured}
      </div>

      <div className="w-full md:w-[240px] lg:w-[280px] shrink-0 flex flex-col gap-4">
        <p className="text-sm text-[#6F6560]">All pages</p>
        {months.map(([key, pages]) => (
          <div key={key} className="flex flex-col gap-2">
            <p className="text-xs text-[#6F6560]">{monthLabel(pages[0].createdAt)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-3 items-stretch">
              {pages.map((keep) => (
                <button
                  key={keep.id}
                  type="button"
                  onClick={() => onOpen(keep)}
                  className="h-full flex flex-col text-left rounded-[12px] overflow-hidden border border-[#2A2422]/10 bg-[#FFFCF8] cursor-pointer"
                >
                  <span className="relative block w-full aspect-[4/5] overflow-hidden bg-[#E8DDD4]">
                    <img
                      src={keep.imageDataUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover object-top"
                    />
                  </span>
                  <span className="mt-auto px-2 py-1.5 min-h-[2.7rem] text-[11px] leading-snug text-[#2A2422] line-clamp-2 break-words">
                    {keep.memoryTitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
