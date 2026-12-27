import React, { useEffect, useState } from 'react';
import { CapturedPhoto } from '../types';
import { renderPhotoPreview } from '../utils/canvasExport';

interface FilteredPhotoPreviewProps {
  photo: CapturedPhoto;
  compareOriginal?: boolean;
  className?: string;
  alt?: string;
}

/**
 * Large preview that runs the same canvas filter + overlay path as the exported strip.
 * Thumbnails stay on cheap CSS filters so the tray stays quick.
 */
export const FilteredPhotoPreview: React.FC<FilteredPhotoPreviewProps> = ({
  photo,
  compareOriginal = false,
  className,
  alt = 'Look preview',
}) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const previewPhoto: CapturedPhoto = compareOriginal
      ? { ...photo, filterId: 'original', filterIntensity: 0 }
      : photo;

    renderPhotoPreview(previewPhoto, 720, 540)
      .then((src) => {
        if (!cancelled) setUrl(src);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [
    photo.originalDataUrl,
    photo.filteredDataUrl,
    photo.filterId,
    photo.filterIntensity,
    compareOriginal,
  ]);

  return (
    <img
      src={url || photo.originalDataUrl}
      alt={alt}
      className={className}
    />
  );
};
