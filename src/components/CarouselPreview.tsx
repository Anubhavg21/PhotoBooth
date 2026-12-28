import React from 'react';

interface CarouselPreviewProps {
  slides: string[];
  index: number;
  onIndexChange: (index: number) => void;
}

export const CarouselPreview: React.FC<CarouselPreviewProps> = ({ slides, index, onIndexChange }) => {
  if (slides.length === 0) return null;
  const safeIndex = Math.min(index, slides.length - 1);

  return (
    <div className="w-full flex flex-col items-center gap-3">
      <img
        src={slides[safeIndex]}
        alt={`Carousel slide ${safeIndex + 1}`}
        className="w-full h-auto max-h-[620px] object-contain rounded shadow"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onIndexChange(Math.max(0, safeIndex - 1))}
          className="px-2.5 py-1 rounded-lg text-xs font-bold border border-[#1F1D1D]/15 bg-white cursor-pointer"
        >
          Prev
        </button>
        <span className="text-[11px] font-bold text-[#52525B]">
          {safeIndex + 1} / {slides.length}
        </span>
        <button
          type="button"
          onClick={() => onIndexChange(Math.min(slides.length - 1, safeIndex + 1))}
          className="px-2.5 py-1 rounded-lg text-xs font-bold border border-[#1F1D1D]/15 bg-white cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
};
