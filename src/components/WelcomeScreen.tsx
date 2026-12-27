import React, { useState, useMemo } from 'react';
import { Camera, ArrowRight, Sparkles, Box, Layers, Film } from 'lucide-react';
import { BrandingConfig } from '../types';
import { createSamplePhoto } from '../utils/sampleImages';
import { SpatialStage3D, SpatialMode, SpatialShader } from './SpatialStage3D';

interface WelcomeScreenProps {
  branding: BrandingConfig;
  onStartBooth: () => void;
  onOpenExplore: () => void;
  onUseSamplePhotos: () => void;
  onOpenPersonalize: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStartBooth,
  onUseSamplePhotos,
}) => {
  const [heroMode, setHeroMode] = useState<SpatialMode>('orbit');
  const [heroShader, setHeroShader] = useState<SpatialShader>('holo');

  const sampleUrls = useMemo(
    () => [
      createSamplePhoto(0, 'Spatial', 'Live 3D Stage'),
      createSamplePhoto(1, 'Hologram', 'WebGL Shaders'),
      createSamplePhoto(2, 'Motion', '4s 3D Loops'),
      createSamplePhoto(3, 'Private', '100% On-Device'),
    ],
    []
  );

  return (
    <div className="relative min-h-[calc(100vh-64px)] bg-spatial text-[#FAFAFA] flex flex-col justify-between overflow-hidden">
      {/* Subtle animated ambient orbs */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-cyan-500/15 blur-[110px] animate-pulse" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 w-[440px] h-[440px] rounded-full bg-purple-500/15 blur-[120px]" />

      <div className="max-w-6xl mx-auto w-full my-auto px-4 sm:px-6 py-10 sm:py-14 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Clean Modern Editorial Copy & Single Bold CTA */}
          <div className="lg:col-span-6 flex flex-col gap-6 text-left">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full glass-pill text-xs font-semibold tracking-wide text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>SPATIAL 3D CAMERA · 100% ON-DEVICE</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight font-display leading-[1.05] text-white">
              Your camera,{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 bg-clip-text text-transparent">
                in 3D space.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-400 font-normal leading-relaxed max-w-lg">
              Shoot with real-time WebGL shaders, turn 4 shots into a spinning 3D photo cube, and export 3D motion loops ready for Stories or Reels.
            </p>

            {/* Primary CTA + Quick Demo */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                onClick={onStartBooth}
                className="group inline-flex items-center justify-center gap-3 bg-white hover:bg-cyan-300 text-[#09090B] font-extrabold text-base px-7 py-4 rounded-2xl shadow-[0_0_35px_rgba(34,211,238,0.28)] active:scale-95 transition-all cursor-pointer"
              >
                <Camera className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                <span>Launch 3D Camera</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onUseSamplePhotos}
                className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-2xl glass-pill hover:bg-white/10 text-sm font-bold text-zinc-200 active:scale-95 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-purple-300" />
                <span>Try 3D Studio Demo</span>
              </button>
            </div>

            {/* Minimal 3-pill capability strip */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 max-w-md">
              <div className="flex flex-col gap-1">
                <Box className="w-4 h-4 text-cyan-300" />
                <span className="text-xs font-bold text-white">3D Viewfinder</span>
                <span className="text-[11px] text-zinc-500">Prism, CRT & Cube</span>
              </div>
              <div className="flex flex-col gap-1">
                <Film className="w-4 h-4 text-purple-300" />
                <span className="text-xs font-bold text-white">4s Video Loops</span>
                <span className="text-[11px] text-zinc-500">1-tap 3D recording</span>
              </div>
              <div className="flex flex-col gap-1">
                <Layers className="w-4 h-4 text-pink-300" />
                <span className="text-xs font-bold text-white">Zero Uploads</span>
                <span className="text-[11px] text-zinc-500">Runs in WebGL</span>
              </div>
            </div>
          </div>

          {/* Right: Interactive 3D Hero Stage */}
          <div className="lg:col-span-6 flex flex-col items-center gap-4">
            <div className="relative w-full aspect-[4/3] max-w-[520px] rounded-3xl glass-panel overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.65)]">
              <SpatialStage3D
                imageUrls={sampleUrls}
                mode={heroMode}
                shader={heroShader}
                autoSpin={heroMode === 'cube'}
                interactive={true}
              />

              <div className="pointer-events-none absolute top-3.5 left-4 px-2.5 py-1 rounded-full bg-black/50 border border-white/10 text-[10px] font-mono tracking-wider text-zinc-300">
                DRAG OR MOVE CURSOR TO TILT 3D
              </div>
            </div>

            {/* Interactive 3D Hero Mode Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  { id: 'orbit', label: 'Orbit Stage', shader: 'holo' },
                  { id: 'crt', label: 'Curved CRT', shader: 'cyber' },
                  { id: 'cube', label: '3D Photo Cube', shader: 'natural' },
                ] as { id: SpatialMode; label: string; shader: SpatialShader }[]
              ).map((item) => {
                const active = heroMode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setHeroMode(item.id);
                      setHeroShader(item.shader);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-300 text-[#09090B] shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                        : 'glass-pill text-zinc-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-4 border-t border-white/5 text-[11px] text-zinc-500 relative z-10">
        Click & Keep · Spatial 3D Camera · 100% Client-Side WebGL
      </footer>
    </div>
  );
};
