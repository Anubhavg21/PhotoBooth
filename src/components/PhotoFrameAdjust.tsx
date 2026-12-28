import React from 'react';
import { CapturedPhoto, PhotoCrop } from '../types';

const DEFAULT_CROP: PhotoCrop = { zoom: 1, offsetX: 0, offsetY: 0 };

interface PhotoFrameAdjustProps {
  photos: CapturedPhoto[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onChangeCrop: (index: number, crop: PhotoCrop | undefined) => void;
}

export const PhotoFrameAdjust: React.FC<PhotoFrameAdjustProps> = ({
  photos,
  selectedIndex,
  onSelectIndex,
  onChangeCrop,
}) => {
  const photo = photos[selectedIndex] || photos[0];
  if (!photo) return null;
  const crop = photo.crop || DEFAULT_CROP;

  const update = (patch: Partial<PhotoCrop>) => {
    onChangeCrop(selectedIndex, { ...crop, ...patch });
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-[#2A2422]">Adjust photo in the page</p>
        <p className="text-[12px] text-[#6F6560] mt-0.5">
          Pick a photo, zoom in, then drag the preview to place the face.
        </p>
      </div>

      {photos.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {photos.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectIndex(idx)}
              className={`relative w-12 h-14 rounded-lg overflow-hidden border-2 ${
                idx === selectedIndex ? 'border-[#1F1D1D]' : 'border-black/10'
              }`}
            >
              <img
                src={item.filteredDataUrl || item.originalDataUrl}
                alt={`Photo ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0.5 left-0.5 bg-[#1F1D1D]/80 text-[#FEF08A] text-[9px] font-bold px-1 rounded">
                {idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      <label className="block space-y-1">
        <div className="flex justify-between text-xs font-bold text-[#1F1D1D]">
          <span>Zoom</span>
          <span className="font-mono text-[#52525B]">{crop.zoom.toFixed(2)}x</span>
        </div>
        <input
          type="range"
          min="1"
          max="2.4"
          step="0.02"
          value={crop.zoom}
          onChange={(e) => update({ zoom: Number(e.target.value) })}
          className="w-full accent-[#1F1D1D] h-2 bg-gray-200 rounded cursor-pointer"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1">
          <span className="text-xs font-bold text-[#1F1D1D]">Move left / right</span>
          <input
            type="range"
            min="-1"
            max="1"
            step="0.02"
            value={crop.offsetX}
            onChange={(e) => update({ offsetX: Number(e.target.value) })}
            className="w-full accent-[#1F1D1D] h-2 bg-gray-200 rounded cursor-pointer"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-bold text-[#1F1D1D]">Move up / down</span>
          <input
            type="range"
            min="-1"
            max="1"
            step="0.02"
            value={crop.offsetY}
            onChange={(e) => update({ offsetY: Number(e.target.value) })}
            className="w-full accent-[#1F1D1D] h-2 bg-gray-200 rounded cursor-pointer"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={() => onChangeCrop(selectedIndex, undefined)}
        className="text-xs font-bold text-rose-600 hover:underline"
      >
        Reset framing
      </button>
    </div>
  );
};

export function cropFromDrag(
  crop: PhotoCrop | undefined,
  dx: number,
  dy: number,
  width: number,
  height: number
): PhotoCrop {
  const current = crop || DEFAULT_CROP;
  const zoom = Math.max(1.05, current.zoom);
  return {
    zoom,
    offsetX: Math.max(-1, Math.min(1, current.offsetX - dx / Math.max(80, width * 0.35))),
    offsetY: Math.max(-1, Math.min(1, current.offsetY - dy / Math.max(80, height * 0.35))),
  };
}
