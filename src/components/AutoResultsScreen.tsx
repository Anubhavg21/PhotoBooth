import React, { useState, useEffect } from 'react';
import { Download, Sparkles, Sliders, RotateCcw, Share2, Check, Heart, BookmarkPlus } from 'lucide-react';
import confetti from 'canvas-confetti';
import { CapturedPhoto, BrandingConfig, GeneratedDesign } from '../types';
import { generateAutoMemories } from '../utils/autoDesignEngine';
import { renderCompositionToCanvas, renderStoryCardCanvas } from '../utils/canvasExport';
import { saveKeep } from '../utils/keeps';
import { softMemoryTitle } from '../utils/memoryTitle';
import {
  isIOS,
  canvasToBlob,
  saveOrDownloadImage,
  saveOrDownloadMultipleImages,
  triggerBlobDownload,
} from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';

interface AutoResultsScreenProps {
  photos: CapturedPhoto[];
  branding: BrandingConfig;
  onCustomizeDesign: (design: GeneratedDesign) => void;
  onRetake: () => void;
  onOpenKeeps?: () => void;
}

export const AutoResultsScreen: React.FC<AutoResultsScreenProps> = ({
  photos,
  branding,
  onCustomizeDesign,
  onRetake,
  onOpenKeeps,
}) => {
  // Generate the curated automatic designs
  const [designs, setDesigns] = useState<GeneratedDesign[]>([]);
  const [selectedDesignIndex, setSelectedDesignIndex] = useState<number>(0);

  // Memory note & mood for Keeps
  const [memoryTitle, setMemoryTitle] = useState<string>(() => softMemoryTitle());
  const [selectedMood, setSelectedMood] = useState<string>('🎀');
  const [savedKeepIds, setSavedKeepIds] = useState<Record<string, boolean>>({});

  // Rendered preview cache for each design
  const [renderedPreviews, setRenderedPreviews] = useState<{ [key: string]: string }>({});
  const [isRendering, setIsRendering] = useState(true);

  // Export settings
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg'>('png');
  const [exportRatio, setExportRatio] = useState<'strip' | 'story'>('strip');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  // iOS Save to Photos fallback modal
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [modalImageUrls, setModalImageUrls] = useState<string[]>([]);
  const [modalFilename, setModalFilename] = useState<string>('click-and-keep.png');
  const [modalBlob, setModalBlob] = useState<Blob | null>(null);

  // Generate designs on mount or photos/branding/memoryTitle change
  useEffect(() => {
    const autoDesigns = generateAutoMemories(photos, branding, memoryTitle);
    setDesigns(autoDesigns);
  }, [photos, branding, memoryTitle]);

  // Trigger celebration confetti once on mount
  useEffect(() => {
    try {
      confetti({
        particleCount: 75,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#FEF08A', '#FBCFE8', '#E9D5FF', '#1F1D1D'],
      });
    } catch {
      // ignore
    }
  }, []);

  // Render previews for each design
  useEffect(() => {
    if (designs.length === 0) return;
    let isCancelled = false;

    const renderAll = async () => {
      setIsRendering(true);
      const cache: { [key: string]: string } = {};

      for (const design of designs) {
        if (isCancelled) return;
        try {
          const canvas = await renderCompositionToCanvas(
            design.photos,
            design.frameConfig,
            design.stickers,
            design.captions
          );
          cache[design.id] = canvas.toDataURL('image/jpeg', 0.92);
        } catch (e) {
          console.error('Error rendering auto preview', e);
        }
      }

      if (!isCancelled) {
        setRenderedPreviews(cache);
        setIsRendering(false);
      }
    };

    renderAll();
    return () => {
      isCancelled = true;
    };
  }, [designs]);

  const activeDesign = designs[selectedDesignIndex] || designs[0];
  const activePreviewUrl = activeDesign ? renderedPreviews[activeDesign.id] : null;

  // Save active strip to private Keeps drawer
  const handleSaveToKeeps = async () => {
    if (!activeDesign) return;
    try {
      let dataUrl = activePreviewUrl;
      if (!dataUrl) {
        const canvas = await renderCompositionToCanvas(
          activeDesign.photos,
          activeDesign.frameConfig,
          activeDesign.stickers,
          activeDesign.captions
        );
        dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      }
      await saveKeep({
        memoryTitle: memoryTitle.trim() || softMemoryTitle(),
        lookName: activeDesign.name,
        imageDataUrl: dataUrl,
        mood: selectedMood,
      });
      setSavedKeepIds((prev) => ({ ...prev, [activeDesign.id]: true }));
      setDownloadNotice('Tucked into your Keeps drawer 💌');
      setTimeout(() => setDownloadNotice(null), 3500);
    } catch (e) {
      console.error('Failed to save keep', e);
    }
  };

  // Single download action (Cross-platform: iOS Web Share / Android & PC Blob download)
  const handleDownloadActive = async () => {
    if (!activeDesign) return;
    setIsRendering(true);
    try {
      const canvas =
        exportRatio === 'story'
          ? await renderStoryCardCanvas(
              activeDesign.photos,
              activeDesign.frameConfig,
              activeDesign.stickers,
              activeDesign.captions
            )
          : await renderCompositionToCanvas(
              activeDesign.photos,
              activeDesign.frameConfig,
              activeDesign.stickers,
              activeDesign.captions
            );

      const mimeType = exportFormat === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mimeType, 0.95);
      const blob = await canvasToBlob(canvas, mimeType, 0.95);

      const now = new Date();
      const dateFormatted = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const prefix = branding.showRecipientName && branding.recipientName
        ? `${branding.recipientName.toLowerCase()}-memories`
        : 'click-and-keep';
      const filename = `${prefix}-${activeDesign.id}-${dateFormatted}.${exportFormat}`;

      const res = await saveOrDownloadImage({
        blob,
        dataUrl,
        filename,
        title: `${branding.productName} - ${activeDesign.name}`,
        text: `${branding.tagline} ✨📸`,
        onOpenFallbackModal: (url, fn) => {
          setModalImageUrl(url);
          setModalImageUrls([]);
          setModalFilename(fn);
          setModalBlob(blob);
          setSaveModalOpen(true);
        },
      });

      if (res.success && res.action !== 'modal') {
        const msg = res.message || (isIOS() ? `Saved "${activeDesign.name}" to Photos! ✨` : `Downloaded "${activeDesign.name}"! ✨`);
        setDownloadNotice(msg);
        setTimeout(() => setDownloadNotice(null), 3500);
      }
    } catch (err) {
      console.error('Download error', err);
    } finally {
      setIsRendering(false);
    }
  };

  // Download all 5 designs (Cross-platform: multi-share on iOS / sequential download on PC & Android)
  const handleDownloadAll = async () => {
    setIsRendering(true);
    setDownloadNotice(isIOS() ? 'Packaging all 5 styles for Photos...' : 'Packaging all 5 designs...');
    try {
      const items: Array<{ blob: Blob; filename: string; dataUrl: string }> = [];

      for (let i = 0; i < designs.length; i++) {
        const design = designs[i];
        const canvas = await renderCompositionToCanvas(
          design.photos,
          design.frameConfig,
          design.stickers,
          design.captions
        );

        const mimeType = exportFormat === 'png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.95);
        const blob = await canvasToBlob(canvas, mimeType, 0.95);
        const filename = `click-and-keep-${design.id}-${Date.now()}.${exportFormat}`;
        items.push({ blob, filename, dataUrl });
      }

      const res = await saveOrDownloadMultipleImages({
        items,
        title: `${branding.productName} - All 5 Styles`,
        onOpenFallbackModal: (urls) => {
          setModalImageUrl(null);
          setModalImageUrls(urls);
          setSaveModalOpen(true);
        },
      });

      if (res.success && res.action !== 'modal') {
        const msg = res.message || (isIOS() ? 'All 5 styles saved to Photos! 🎉' : 'All 5 designs downloaded! 🎉');
        setDownloadNotice(msg);
        setTimeout(() => setDownloadNotice(null), 4000);
      }
    } catch (e) {
      console.error('Download all error', e);
    } finally {
      setIsRendering(false);
    }
  };

  // Web Share API
  const handleShare = async () => {
    if (!activeDesign) return;
    try {
      const canvas = await renderCompositionToCanvas(
        activeDesign.photos,
        activeDesign.frameConfig,
        activeDesign.stickers,
        activeDesign.captions
      );

      const mimeType = exportFormat === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mimeType, 0.95);
      const blob = await canvasToBlob(canvas, mimeType, 0.95);
      const filename = `click-and-keep-${activeDesign.id}.${exportFormat}`;

      await saveOrDownloadImage({
        blob,
        dataUrl,
        filename,
        title: branding.productName,
        text: `${branding.tagline} ✨📸`,
        onOpenFallbackModal: (url, fn) => {
          setModalImageUrl(url);
          setModalImageUrls([]);
          setModalFilename(fn);
          setModalBlob(blob);
          setSaveModalOpen(true);
        },
      });
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 sm:py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border-2 border-[#1F1D1D]/15 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#1F1D1D] font-display">
              Ready-Made Core Memories
            </h2>
            <Sparkles className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-xs sm:text-sm text-[#52525B] font-medium mt-0.5">
            {designs.length} curated aesthetic styles automatically made from your shots. Pick your favorite, save it to Keeps, or download all!
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRetake}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border-2 border-black/20 hover:bg-black/5 text-[#1F1D1D] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake Photos</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Large High-Res Preview of Selected Design (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="relative w-full max-w-[380px] sm:max-w-[440px] bg-neutral-100 p-3 rounded-2xl border-2 border-[#1F1D1D] shadow-scrapbook flex items-center justify-center min-h-[500px]">
            {isRendering && !activePreviewUrl ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center px-6">
                <div className="w-12 h-12 rounded-2xl bg-[#FBCFE8] border-2 border-[#1F1D1D] flex items-center justify-center text-2xl animate-bounce shadow-button">
                  🎞️
                </div>
                <p className="font-handwriting text-2xl text-[#1F1D1D]">
                  developing your strip...
                </p>
                <p className="text-xs text-gray-500 font-medium">
                  adding {activeDesign?.name || 'film'} warmth on-device
                </p>
              </div>
            ) : activePreviewUrl ? (
              <img
                src={activePreviewUrl}
                alt={activeDesign?.name || 'Preview'}
                className="w-full h-auto max-h-[660px] object-contain rounded shadow transition-opacity duration-300"
              />
            ) : null}
          </div>

          <div className="text-center mt-3">
            <span className="text-xs text-gray-500 font-mono">
              Composited Canvas Output • {activeDesign?.name} • 100% Client-Side
            </span>
          </div>
        </div>

        {/* Right: Design Selector Cards & Quick Actions (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Memory Note & Mood Card */}
          <div className="bg-white p-4 rounded-2xl border-2 border-[#1F1D1D]/15 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#1F1D1D] font-display uppercase tracking-wider">
                Name this memory
              </span>
              <div className="flex items-center gap-1">
                {['🎀', '🫶', '✨', '🫧', '💌'].map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedMood(m)}
                    className={`w-7 h-7 rounded-full text-sm flex items-center justify-center transition-all ${
                      selectedMood === m
                        ? 'bg-[#FBCFE8] border-2 border-[#1F1D1D] scale-110'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={memoryTitle}
              onChange={(e) => setMemoryTitle(e.target.value)}
              placeholder="e.g. late night iced matcha run"
              className="w-full px-3 py-2 text-sm font-handwriting text-xl rounded-xl border-2 border-[#1F1D1D]/15 focus:border-[#1F1D1D] focus:outline-none bg-[#FDFBF7]"
            />
          </div>

          {/* 6 Generated Design Options Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#1F1D1D] font-display uppercase tracking-wider block">
                Pick a vibe ({designs.length} looks):
              </span>
              <span className="text-[11px] font-bold text-gray-500">
                Tap to preview
              </span>
            </div>

            <div className="flex flex-col gap-2.5 max-h-[390px] overflow-y-auto pr-1">
              {designs.map((design, idx) => {
                const isSelected = selectedDesignIndex === idx;
                const thumb = renderedPreviews[design.id];
                return (
                  <button
                    key={design.id}
                    onClick={() => setSelectedDesignIndex(idx)}
                    className={`flex items-center gap-3.5 p-3 rounded-2xl border-2 text-left transition-all ${
                      isSelected
                        ? 'border-[#1F1D1D] bg-[#FEF08A]/35 shadow-button scale-[1.01]'
                        : 'border-black/15 bg-white hover:border-black/30'
                    }`}
                  >
                    {/* Small thumbnail preview */}
                    <div className="w-14 h-16 rounded-lg overflow-hidden bg-gray-100 border border-black/10 flex-shrink-0 flex items-center justify-center">
                      {thumb ? (
                        <img src={thumb} alt={design.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-sm text-[#1F1D1D] font-display">
                          {design.name}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-black/20 text-gray-700">
                          {design.badge}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">
                        {design.description}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-[#1F1D1D] text-[#FEF08A] flex items-center justify-center flex-shrink-0">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Download & Share Actions Card */}
          <div className="bg-white p-5 rounded-2xl border-2 border-[#1F1D1D]/15 shadow-sm space-y-3">
            {/* Size & Format toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/10 text-xs">
              <div className="flex items-center gap-1">
                {([
                  { id: 'strip', label: 'Strip' },
                  { id: 'story', label: 'IG Story 9:16' },
                ] as const).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setExportRatio(r.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      exportRatio === r.id
                        ? 'bg-[#FBCFE8] text-[#1F1D1D] border border-[#1F1D1D]'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {(['png', 'jpeg'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setExportFormat(fmt)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase transition-all ${
                      exportFormat === fmt
                        ? 'bg-[#1F1D1D] text-[#FEF08A]'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Save to Keeps + Download Row */}
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={handleSaveToKeeps}
                disabled={isRendering}
                className={`flex-1 flex items-center justify-center gap-2 font-extrabold text-sm py-3.5 px-4 rounded-2xl border-2 border-[#1F1D1D] shadow-button active:scale-95 transition-all cursor-pointer ${
                  activeDesign && savedKeepIds[activeDesign.id]
                    ? 'bg-[#DCFCE7] text-[#14532D]'
                    : 'bg-[#FBCFE8] hover:bg-[#F9A8D4] text-[#1F1D1D]'
                }`}
              >
                {activeDesign && savedKeepIds[activeDesign.id] ? (
                  <>
                    <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                    <span>Saved in Keeps</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4" />
                    <span>Save to Keeps</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDownloadActive}
                disabled={isRendering}
                className="flex-1 flex items-center justify-center gap-2 bg-[#1F1D1D] hover:bg-[#333033] text-[#FEF08A] font-extrabold text-sm py-3.5 px-4 rounded-2xl border-2 border-[#1F1D1D] shadow-button active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isIOS() ? 'Save to Photos' : 'Download'}</span>
              </button>
            </div>

            {activeDesign && savedKeepIds[activeDesign.id] && onOpenKeeps && (
              <button
                onClick={onOpenKeeps}
                className="w-full text-xs font-bold text-[#1F1D1D] underline underline-offset-2 hover:opacity-75 py-0.5"
              >
                Open your Keeps drawer 💌 →
              </button>
            )}

            {/* iOS Helper Hint */}
            {isIOS() && (
              <p className="text-[11px] text-gray-500 text-center font-medium -mt-1">
                💡 Tip: Tap <strong>"Save Image"</strong> in the iOS popup to save to Camera Roll
              </p>
            )}

            {/* Download / Save All 5 Designs */}
            <button
              onClick={handleDownloadAll}
              disabled={isRendering}
              className="w-full flex items-center justify-center gap-2 bg-[#F5EFEB] hover:bg-[#EADBCC] text-[#1F1D1D] font-bold text-xs sm:text-sm py-2.5 rounded-xl border border-[#1F1D1D]/30 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{isIOS() ? `Save All ${designs.length} Styles to Photos` : `Download All ${designs.length} Styles`}</span>
            </button>

            {/* Native Share / Additional Actions */}
            <button
              onClick={handleShare}
              disabled={isRendering}
              className="w-full flex items-center justify-center gap-1.5 text-xs text-gray-600 hover:text-black font-semibold py-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share with friends</span>
            </button>

            {downloadNotice && (
              <p className="text-center text-xs font-bold text-emerald-600 animate-fade-in bg-emerald-50 py-1.5 px-2.5 rounded-lg border border-emerald-200">
                {downloadNotice}
              </p>
            )}
          </div>

          {/* Customize CTA Card */}
          <div className="bg-[#FBCFE8]/30 p-4 rounded-2xl border-2 border-[#1F1D1D] shadow-sm flex items-center justify-between gap-3">
            <div>
              <h4 className="font-extrabold text-xs text-[#1F1D1D] font-display">
                Want to fine-tune this style?
              </h4>
              <p className="text-[11px] text-gray-600 font-medium">
                Open studio initialized with {activeDesign?.name}
              </p>
            </div>

            <button
              onClick={() => activeDesign && onCustomizeDesign(activeDesign)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gray-50 border-2 border-[#1F1D1D] rounded-xl text-xs font-extrabold text-[#1F1D1D] shadow-button active:scale-95 transition-all flex-shrink-0 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
          </div>
        </div>
      </div>

      {/* iOS Save to Photos Fallback Modal */}
      <SaveToPhotosModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        imageUrl={modalImageUrl}
        imageUrls={modalImageUrls}
        filename={modalFilename}
        onShareSheet={handleShare}
        onDirectDownload={() => {
          if (modalBlob) {
            triggerBlobDownload(modalBlob, modalFilename);
          }
        }}
      />
    </div>
  );
};
