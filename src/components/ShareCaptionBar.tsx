import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { ShareFormat, shareCaption } from '../utils/shareKit';

interface ShareCaptionBarProps {
  title: string;
  format: ShareFormat;
  productName?: string;
}

export const ShareCaptionBar: React.FC<ShareCaptionBarProps> = ({ title, format, productName }) => {
  const [copied, setCopied] = useState(false);
  const caption = shareCaption(title, format, productName);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-[12px] bg-[#F6F1EA] border border-[#2A2422]/10 px-3 py-2">
      <p className="flex-1 min-w-0 text-sm text-[#6F6560] truncate">{caption}</p>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 text-sm font-semibold text-[#2A2422] cursor-pointer"
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Copied' : 'Copy caption'}
      </button>
    </div>
  );
};
