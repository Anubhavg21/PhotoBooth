import React, { useState } from 'react';
import { downloadAlbumCopy } from '../utils/albumCopy';

interface KeptPageConfirmProps {
  imageUrl: string;
  title: string;
  onOpenAlbum: () => void;
}

export const KeptPageConfirm: React.FC<KeptPageConfirmProps> = ({ imageUrl, title, onOpenAlbum }) => {
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleKeepCopy = async () => {
    setBusy(true);
    try {
      const result = await downloadAlbumCopy();
      setNotice(
        result === 'saved'
          ? 'Album copy downloaded. Keep that file somewhere safe.'
          : 'Keep a page first, then save a copy of the album.'
      );
    } catch {
      setNotice('Could not save a copy of the album.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-5 sm:py-8 flex flex-col items-center gap-4 text-[#2A2422]">
      <p className="text-xs tracking-[0.16em] uppercase text-[#6F6560]">Kept</p>
      <img
        src={imageUrl}
        alt={title}
        className="w-full max-h-[68dvh] sm:max-h-[72vh] object-contain rounded-[14px] bg-[#EFE6DC] shadow-paper border border-[#2A2422]/10"
      />
      <h1 className="font-serif text-3xl text-center break-words">{title}</h1>
      <p className="text-sm text-[#6F6560] text-center">This page is kept on this device.</p>
      <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto sm:justify-center">
        <button type="button" onClick={onOpenAlbum} className="btn-primary w-full sm:w-auto">
          Open album
        </button>
        <button type="button" onClick={() => handleKeepCopy().catch(() => undefined)} disabled={busy} className="btn-secondary w-full sm:w-auto">
          Keep a copy
        </button>
      </div>
      {notice && <p className="text-sm text-[#6F6560] text-center">{notice}</p>}
    </div>
  );
};
