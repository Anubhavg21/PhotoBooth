import React from 'react';
import { Plus } from 'lucide-react';

interface NavbarProps {
  screen: 'album' | 'camera' | 'page' | 'spatial' | 'recap';
  hasSession: boolean;
  albumClosed: boolean;
  pageOpen: boolean;
  onHome: () => void;
  onNewPage: () => void;
  onReset: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  screen,
  hasSession,
  albumClosed,
  pageOpen,
  onHome,
  onNewPage,
  onReset,
}) => {
  const goAlbum = () => {
    if (hasSession && screen !== 'album') onReset();
    else onHome();
  };

  const showNewPage = screen === 'album' && !albumClosed && !pageOpen;

  return (
    <header className="sticky top-0 z-40 bg-[#F6F1EA]/92 backdrop-blur-md border-b border-[#2A2422]/10 px-4 py-3">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        <button onClick={goAlbum} className="flex items-center gap-2.5 text-left cursor-pointer">
          <img src="/favicon.svg" alt="" className="w-9 h-9 rounded-[12px]" />
          <div>
            <p className="font-serif text-lg leading-none text-[#2A2422]">Kept</p>
            <p className="text-[11px] text-[#6F6560] mt-1 hidden sm:block">Private album, kept on this device</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {showNewPage ? (
            <button onClick={onNewPage} className="btn-primary">
              <Plus className="w-4 h-4" />
              New page
            </button>
          ) : screen !== 'album' ? (
            <button onClick={goAlbum} className="btn-secondary">
              Album
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
};
