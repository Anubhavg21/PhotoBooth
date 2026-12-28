import React from 'react';
import { X, Download } from 'lucide-react';

interface SaveToPhotosModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
  imageUrls?: string[];
  filename?: string;
  onShareSheet?: () => void;
  onDirectDownload?: () => void;
}

export const SaveToPhotosModal: React.FC<SaveToPhotosModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  imageUrls,
  filename = 'kept-photo.png',
  onShareSheet,
  onDirectDownload,
}) => {
  if (!isOpen) return null;

  const images = imageUrls && imageUrls.length > 0 ? imageUrls : imageUrl ? [imageUrl] : [];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#2A2422]/45">
      <div
        className="w-full max-w-lg max-h-[92vh] bg-[#F6F1EA] border border-[#2A2422]/10 shadow-paper rounded-[14px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-[#2A2422]/10 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl text-[#2A2422]">Save to Photos</h3>
            <p className="text-sm text-[#6F6560] mt-1">
              Press and hold the page, then save it to Photos.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-[#2A2422] flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 flex flex-col items-center gap-4">
          {images.map((src, index) => (
            <div key={index} className="flex flex-col items-center gap-2 w-full max-w-sm">
              {images.length > 1 && (
                <span className="text-xs text-[#6F6560]">Page {index + 1}</span>
              )}
              <img
                src={src}
                alt={filename}
                className="max-h-[48vh] sm:max-h-[55vh] w-auto rounded-[12px] object-contain bg-[#FFFCF8]"
                style={{
                  WebkitTouchCallout: 'default',
                  userSelect: 'auto',
                  touchAction: 'auto',
                  pointerEvents: 'auto',
                }}
              />
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-[#2A2422]/10 flex flex-col gap-2">
          {onShareSheet && (
            <button type="button" onClick={onShareSheet} className="btn-primary w-full">
              Open share menu
            </button>
          )}
          <div className="flex items-center gap-2">
            {onDirectDownload && (
              <button type="button" onClick={onDirectDownload} className="btn-secondary flex-1">
                <Download className="w-4 h-4" />
                Download
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
