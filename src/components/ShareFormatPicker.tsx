import React from 'react';
import { SHARE_FORMATS, ShareFormat } from '../utils/shareKit';

interface ShareFormatPickerProps {
  value: ShareFormat;
  onChange: (format: ShareFormat) => void;
}

const VISIBLE: ShareFormat[] = ['page', 'story', 'dump', 'lockscreen', 'carousel'];

export const ShareFormatPicker: React.FC<ShareFormatPickerProps> = ({ value, onChange }) => {
  return (
    <div className="space-y-2">
      <p className="text-sm text-[#6F6560]">Share as</p>
      <div className="grid grid-cols-2 gap-2">
        {SHARE_FORMATS.filter((format) => VISIBLE.includes(format.id)).map((format) => {
          const active = value === format.id;
          return (
            <button
              key={format.id}
              type="button"
              onClick={() => onChange(format.id)}
              className={`text-left p-2.5 rounded-[12px] border cursor-pointer ${
                active ? 'border-[#2A2422] bg-[#EFE6DC]' : 'border-[#2A2422]/10 bg-[#FFFCF8]'
              }`}
            >
              <span className="block text-sm font-semibold text-[#2A2422]">{format.label}</span>
              <span className="block text-[11px] text-[#6F6560] mt-0.5">{format.hint}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
