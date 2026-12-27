import React from 'react';
import { Camera, Sparkles, ShieldCheck, RotateCcw, Settings, Heart } from 'lucide-react';
import { Step, BrandingConfig } from '../types';
import { getAccentColor } from '../utils/brandingConfig';

interface NavbarProps {
  currentStep: Step;
  onNavigate: (step: Step) => void;
  hasPhotos: boolean;
  onReset: () => void;
  onOpenExplore: () => void;
  onOpenPersonalize: () => void;
  branding: BrandingConfig;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentStep,
  onNavigate,
  hasPhotos,
  onReset,
  onOpenExplore,
  onOpenPersonalize,
  branding,
}) => {
  const steps: { id: Step; label: string; icon: string; needsPhotos?: boolean }[] = [
    { id: 'camera', label: '3D Cam', icon: '🎥' },
    { id: 'spatial-studio', label: '3D Studio', icon: '🧊', needsPhotos: true },
    { id: 'keeps', label: 'Keeps', icon: '💠' },
  ];

  const tweakSteps: Step[] = ['auto-results', 'review', 'filter', 'frame', 'stickers', 'export'];
  const inTweak = tweakSteps.includes(currentStep);

  const accent = getAccentColor(branding.accentTheme);

  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/85 backdrop-blur-xl border-b border-white/10 px-4 py-2.5 text-[#FAFAFA]">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
        {/* Brand / Logo */}
        <button
          onClick={() => onNavigate('welcome')}
          className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-300 to-purple-400 flex items-center justify-center transition-transform group-hover:rotate-6 shadow-[0_0_20px_rgba(34,211,238,0.25)]">
            <Camera className="w-4 h-4 text-[#09090B]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-white font-display">
                {branding.productName}
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                3D
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium hidden xs:block">
              Spatial Camera & 3D Studio
            </p>
          </div>
        </button>

        {/* Step Navigation Pill (Desktop & Tablet) */}
        <nav className="hidden md:flex items-center bg-white/5 p-1 rounded-full border border-white/10">
          {steps.map((s) => {
            const locked = s.needsPhotos && !hasPhotos;
            const isActive = currentStep === s.id || (s.id === 'spatial-studio' && inTweak);
            return (
              <button
                key={s.id}
                onClick={() => {
                  if (!locked) onNavigate(s.id);
                }}
                disabled={locked}
                className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-cyan-300 text-[#09090B] shadow-sm'
                    : locked
                      ? 'text-zinc-600 cursor-not-allowed'
                      : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{s.icon}</span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Privacy Badge */}
          <div
            title="100% Private: Processed in WebGL on your device"
            className="hidden lg:flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/25"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>On-Device</span>
          </div>

          {/* Reset Session button if photos exist */}
          {hasPhotos && (
            <button
              onClick={onReset}
              title="Start a new 3D session"
              className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl glass-pill text-zinc-200 hover:bg-white/15 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">New</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Step Bar */}
      <div className="md:hidden mt-2 pt-2 border-t border-white/10 flex items-center justify-between overflow-x-auto no-scrollbar gap-1 px-1">
        {steps.map((s) => {
          const locked = s.needsPhotos && !hasPhotos;
          const isActive = currentStep === s.id || (s.id === 'spatial-studio' && inTweak);
          return (
            <button
              key={s.id}
              onClick={() => {
                if (!locked) onNavigate(s.id);
              }}
              disabled={locked}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-cyan-300 text-[#09090B]'
                  : locked
                    ? 'text-zinc-600 bg-white/5'
                    : 'text-zinc-300 bg-white/10'
              }`}
            >
              <span>{s.icon}</span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
