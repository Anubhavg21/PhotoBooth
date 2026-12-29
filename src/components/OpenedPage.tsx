import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, Trash2, X } from 'lucide-react';
import { BACK_NOTE_MAX, Keep } from '../utils/keeps';
import { displayDate } from '../utils/memoryTitle';
import { isIOS } from '../utils/downloadHelper';
import { reprintKeepPage, storedPhotos, swapStoredPhotos } from '../utils/pageReprint';
import { canRecordVoice, startVoiceRecording, VoiceRecording } from '../utils/voiceNote';

interface OpenedPageProps {
  keep: Keep;
  partner: Keep | null;
  unpairedPages: Keep[];
  renameValue: string;
  noteValue: string;
  onRenameValue: (value: string) => void;
  onNoteValue: (value: string) => void;
  onRename: () => void;
  onNote: () => void;
  onClose: () => void;
  onDownload: () => void;
  onShare: () => void;
  onDelete: () => void;
  onReprint: () => void;
  onDuplicate: () => void;
  onStory: () => void;
  onPass: () => void;
  onSeeIn3D: () => void;
  onPin: () => void;
  onSaveBackNote: (note: string) => Promise<void>;
  onSwapPhotos: (fromIndex: number, toIndex: number) => Promise<void>;
  onSaveVoice: (dataUrl: string, mime: string) => Promise<void>;
  onRemoveVoice: () => Promise<void>;
  onPair: (otherId: string) => Promise<void>;
  onUnpair: () => Promise<void>;
  onOpenTogether: () => void;
  onDontBringBack: () => void;
  onAllowBack: () => void;
  onPutAside: () => void;
  onBringBack: () => void;
  fromOnThisDay?: boolean;
  notice?: string | null;
}

export const OpenedPage: React.FC<OpenedPageProps> = ({
  keep,
  partner,
  unpairedPages,
  renameValue,
  noteValue,
  onRenameValue,
  onNoteValue,
  onRename,
  onNote,
  onClose,
  onDownload,
  onShare,
  onDelete,
  onReprint,
  onDuplicate,
  onStory,
  onPass,
  onSeeIn3D,
  onPin,
  onSaveBackNote,
  onSwapPhotos,
  onSaveVoice,
  onRemoveVoice,
  onPair,
  onUnpair,
  onOpenTogether,
  onDontBringBack,
  onAllowBack,
  onPutAside,
  onBringBack,
  fromOnThisDay = false,
  notice = null,
}) => {
  const rememberNow = fromOnThisDay && !(keep.backNote || '').trim();
  const [turned, setTurned] = useState(fromOnThisDay);
  const [backNote, setBackNote] = useState(keep.backNote || '');
  const [swapFrom, setSwapFrom] = useState<number | null>(null);
  const [pairPick, setPairPick] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recordingRef = useRef<VoiceRecording | null>(null);
  const photos = storedPhotos(keep);

  useEffect(() => {
    setTurned(fromOnThisDay);
    setBackNote(keep.backNote || '');
    setSwapFrom(null);
    setPairPick(false);
    setVoiceMessage(null);
  }, [keep.id, fromOnThisDay]);

  useEffect(() => {
    setBackNote(keep.backNote || '');
  }, [keep.backNote]);

  useEffect(() => {
    return () => {
      recordingRef.current?.stop();
    };
  }, []);

  const handleBackNote = async () => {
    const next = backNote.trim().slice(0, BACK_NOTE_MAX);
    if (next === (keep.backNote || '')) return;
    await onSaveBackNote(next);
  };

  const handleSwapTap = async (index: number) => {
    if (photos.length < 2) return;
    if (swapFrom === null) {
      setSwapFrom(index);
      return;
    }
    if (swapFrom === index) {
      setSwapFrom(null);
      return;
    }
    await onSwapPhotos(swapFrom, index);
    setSwapFrom(null);
  };

  const handleRecord = async () => {
    setVoiceMessage(null);
    if (!canRecordVoice()) {
      setVoiceMessage('This browser cannot keep a voice note. The page is still here.');
      return;
    }
    try {
      const session = await startVoiceRecording();
      recordingRef.current = session;
      setRecording(true);
      const result = await session.finished;
      recordingRef.current = null;
      setRecording(false);
      await onSaveVoice(result.dataUrl, result.mime);
    } catch (error) {
      recordingRef.current = null;
      setRecording(false);
      setVoiceMessage(error instanceof Error ? error.message : 'The microphone is unavailable. The page is still here.');
    }
  };

  const handleStopRecord = () => {
    recordingRef.current?.stop();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#2A2422]/45 overflow-y-auto p-3 sm:p-6">
      <div className="min-h-full flex items-start justify-center">
        <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto bg-[#F6F1EA] border border-[#2A2422]/10 shadow-paper rounded-[14px] flex flex-col">
          <div className="sticky top-0 z-10 bg-[#F6F1EA] px-4 sm:px-5 pt-4 sm:pt-5 pb-3 flex items-start justify-between gap-3 border-b border-[#2A2422]/10">
            <div className="flex-1 min-w-0">
              <input
                value={renameValue}
                onChange={(e) => onRenameValue(e.target.value)}
                onBlur={onRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                aria-label="Page name"
                className="w-full font-serif text-2xl text-[#2A2422] leading-tight bg-transparent border-b border-transparent focus:border-[#2A2422]/20 focus:outline-none"
              />
              <p className="text-xs text-[#6F6560] mt-1">
                {keep.lookName} · {displayDate(keep.createdAt)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 shrink-0 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-[#2A2422] flex items-center justify-center cursor-pointer"
              aria-label="Close page"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="px-4 sm:px-5 py-3 flex flex-col gap-3">
          {notice && (
            <p className="text-center text-sm text-[#2A2422] bg-[#E7C8C4]/70 py-2 px-3 rounded-[12px]">{notice}</p>
          )}
          {!turned && (
            <textarea
              value={noteValue}
              onChange={(e) => onNoteValue(e.target.value.slice(0, 140))}
              onBlur={onNote}
              rows={2}
              placeholder="A short note, kept on this device"
              aria-label="Page note"
              className="w-full px-0 py-1 text-sm text-[#2A2422] bg-transparent border-b border-transparent focus:border-[#2A2422]/20 focus:outline-none resize-none"
            />
          )}

          {!turned ? (
            <>
              <img
                src={keep.imageDataUrl}
                alt={keep.memoryTitle}
                className="w-full max-h-[68dvh] lg:max-h-[70vh] object-contain rounded-[12px] bg-white"
              />
              <div className="flex items-center gap-2">
                <button onClick={onDownload} className="btn-primary flex-1">
                  <Download className="w-4 h-4" />
                  {isIOS() ? 'Save to Photos' : 'Download'}
                </button>
                <button onClick={onShare} className="btn-secondary">
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
                <button onClick={onDelete} className="btn-secondary text-[#9C3D3D]">
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {photos.length > 0 ? (
                  <>
                    <button onClick={onReprint} className="btn-secondary text-sm w-full whitespace-nowrap">
                      Reprint
                    </button>
                    <button onClick={onDuplicate} className="btn-secondary text-sm w-full whitespace-nowrap">
                      <span className="sm:hidden">Copy this page</span>
                      <span className="hidden sm:inline">Duplicate this page</span>
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[#6F6560] col-span-2">
                    This older page has no original photos to reprint or copy.
                  </p>
                )}
                <button onClick={onStory} className="btn-secondary text-sm w-full whitespace-nowrap">
                  Make a story
                </button>
                <button onClick={onPass} className="btn-secondary text-sm w-full whitespace-nowrap">
                  Pass this page
                </button>
                <button onClick={onSeeIn3D} className="btn-secondary text-sm w-full whitespace-nowrap">
                  See in 3D
                </button>
                <button type="button" onClick={onPin} className="btn-secondary text-sm w-full whitespace-nowrap">
                  {keep.pinned ? 'Unpin from front' : 'Keep in front'}
                </button>
                <button type="button" onClick={() => setTurned(true)} className="btn-secondary text-sm w-full whitespace-nowrap">
                  Turn this page over
                </button>
                {keep.putAside ? (
                  <button type="button" onClick={onBringBack} className="btn-secondary text-sm w-full whitespace-nowrap">
                    Bring this page back
                  </button>
                ) : (
                  <button type="button" onClick={onPutAside} className="btn-secondary text-sm w-full whitespace-nowrap">
                    Put this page aside.
                  </button>
                )}
                {keep.dontBringBack ? (
                  <button type="button" onClick={onAllowBack} className="btn-secondary text-sm w-full whitespace-nowrap">
                    Allow this page back
                  </button>
                ) : (
                  <button type="button" onClick={onDontBringBack} className="btn-secondary text-sm w-full whitespace-nowrap">
                    Don't bring this back.
                  </button>
                )}
                {partner ? (
                  <button type="button" onClick={onOpenTogether} className="btn-secondary text-sm w-full whitespace-nowrap">
                    Open together
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPairPick((value) => !value)}
                    className="btn-secondary text-sm w-full whitespace-nowrap"
                  >
                    Pair with a page
                  </button>
                )}
              </div>

              {partner && (
                <button type="button" onClick={onUnpair} className="btn-text text-sm self-start">
                  Unpair from {partner.memoryTitle}
                </button>
              )}

              {pairPick && !partner && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-[#6F6560]">Choose one other page. A page belongs to one pair.</p>
                  {unpairedPages.length === 0 ? (
                    <p className="text-sm text-[#6F6560]">No other free page is waiting to be paired.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {unpairedPages.map((page) => (
                        <button
                          key={page.id}
                          type="button"
                          onClick={() => onPair(page.id)}
                          className="text-left rounded-[12px] overflow-hidden border border-[#2A2422]/10 bg-[#FFFCF8] cursor-pointer"
                        >
                          <img src={page.imageDataUrl} alt="" className="w-full aspect-[4/5] object-cover" />
                          <span className="block px-2 py-1.5 text-[11px] leading-snug text-[#2A2422] line-clamp-2">
                            {page.memoryTitle}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <p className="text-xs text-[#6F6560]">A voice kept with this page</p>
                {keep.voiceDataUrl ? (
                  <audio controls src={keep.voiceDataUrl} className="w-full" preload="metadata">
                    Voice note
                  </audio>
                ) : (
                  <p className="text-sm text-[#6F6560]">No voice is kept here yet.</p>
                )}
                {voiceMessage && <p className="text-sm text-[#9C3D3D]">{voiceMessage}</p>}
                <div className="flex flex-wrap gap-2">
                  {recording ? (
                    <button type="button" onClick={handleStopRecord} className="btn-primary text-sm">
                      Stop recording
                    </button>
                  ) : (
                    <button type="button" onClick={handleRecord} className="btn-secondary text-sm">
                      {keep.voiceDataUrl ? 'Replace voice' : 'Keep a voice'}
                    </button>
                  )}
                  {keep.voiceDataUrl && !recording && (
                    <button type="button" onClick={onRemoveVoice} className="btn-secondary text-sm">
                      Remove voice
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#6F6560]">A few seconds, kept on this device. Nothing is uploaded.</p>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-[#6F6560]">The back of this page</p>
              <p className="font-serif text-xl text-[#2A2422]">{displayDate(keep.createdAt)}</p>
              {rememberNow && (
                <p className="font-serif text-lg text-[#2A2422]">What do you remember now?</p>
              )}
              <textarea
                value={backNote}
                onChange={(e) => setBackNote(e.target.value.slice(0, BACK_NOTE_MAX))}
                onBlur={handleBackNote}
                rows={5}
                placeholder="A longer note, kept on this device"
                aria-label="Longer page note"
                className="w-full px-3 py-2.5 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-sm focus:outline-none resize-none"
              />
              <p className="text-[11px] text-[#6F6560]">
                {backNote.length} / {BACK_NOTE_MAX}
              </p>
              {photos.length === 0 ? (
                <p className="text-sm text-[#6F6560]">
                  This older page has no stored photos, so a photo cannot be swapped.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-[#6F6560]">
                    {photos.length < 2
                      ? 'This page has one stored photo, so there is nothing to swap it with.'
                      : swapFrom === null
                        ? 'Tap a photo, then tap another stored photo to swap them. The page reprints.'
                        : 'Now tap the photo that should take its place.'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {photos.map((photo, index) => (
                      <button
                        key={photo.id || `${photo.timestamp}-${index}`}
                        type="button"
                        onClick={() => handleSwapTap(index)}
                        className={`rounded-[12px] overflow-hidden border cursor-pointer ${
                          swapFrom === index ? 'border-[#2A2422]' : 'border-[#2A2422]/10'
                        }`}
                      >
                        <img
                          src={photo.filteredDataUrl || photo.originalDataUrl}
                          alt=""
                          className="w-full aspect-[4/5] object-cover bg-[#E8DDD4]"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <button type="button" onClick={() => setTurned(false)} className="btn-secondary text-sm self-start">
                Turn back to the front
              </button>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};

export async function reprintAfterSwap(keep: Keep, fromIndex: number, toIndex: number): Promise<Keep> {
  const photos = swapStoredPhotos(storedPhotos(keep), fromIndex, toIndex);
  const imageDataUrl = await reprintKeepPage({ ...keep, photos }, photos);
  return { ...keep, photos, imageDataUrl };
}
