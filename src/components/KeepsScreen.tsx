import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Archive, Upload, Lock } from 'lucide-react';
import {
  Keep,
  MAX_KEEPS,
  asideKeeps,
  buildAlbumBackup,
  deleteKeep,
  buildPagePass,
  findOnThisDayPages,
  findOpenAgain,
  importKeeps,
  keepsFromLastSevenDays,
  keepsFromThisWeek,
  listKeeps,
  livingKeeps,
  pairKeeps,
  parseKeptFile,
  partnerOf,
  pinKeep,
  restoreKeep,
  unpairKeep,
  updateKeep,
  yearOf,
  yearsReadyToBind,
} from '../utils/keeps';
import { isIOS, saveOrDownloadImage, canvasToBlob, triggerBlobDownload } from '../utils/downloadHelper';
import { SaveToPhotosModal } from './SaveToPhotosModal';
import { createSamplePhoto } from '../utils/sampleImages';
import { renderStoryFromImage, shareCaption } from '../utils/shareKit';
import { AlbumGallery } from './AlbumGallery';
import { AlbumBook } from './AlbumBook';
import { YearBook } from './YearBook';
import { MonthAlbum, defaultMonthKey } from './MonthAlbum';
import { PairSpread } from './PairSpread';
import { OpenedPage, reprintAfterSwap } from './OpenedPage';
import { downloadAlbumCopy } from '../utils/albumCopy';
import { displayDate, monthKey, monthLabel } from '../utils/memoryTitle';
import { renderMonthAlbum } from '../utils/monthAlbum';
import { clearAlbumPin, hasAlbumPin, setAlbumPin, unlockAlbum } from '../utils/albumLock';
import { getAlbumName, setAlbumName } from '../utils/albumPrefs';
import { todaysPrompt } from '../utils/dailyPrompt';
import {
  askReminderPermission,
  canUseNotifications,
  getQuietReminderPrefs,
  parseReminderTime,
  refreshQuietReminderWatch,
  reminderTimeValue,
  setQuietReminderPrefs,
} from '../utils/quietReminder';
import { renderCompositionToCanvas } from '../utils/canvasExport';
import { buildPageConfig } from '../utils/pageStyles';

interface KeepsScreenProps {
  onNewPage: () => void;
  onTogether: () => void;
  onMakeTodayPage: () => void;
  onUseSample: () => void;
  onOpenRecap: (pageIds?: string[]) => void;
  onSeeIn3D: (keep: Keep) => void;
  onReprint: (keep: Keep) => void;
  onDuplicate: (keep: Keep) => void;
  onLockAlbum: () => void;
  onPageOpenChange: (open: boolean) => void;
}

const INSTALL_HINT_KEY = 'kept_install_hint_v1';
const FIRST_RUN_KEY = 'kept_first_run_v1';

export const KeepsScreen: React.FC<KeepsScreenProps> = ({
  onNewPage,
  onTogether,
  onMakeTodayPage,
  onUseSample,
  onOpenRecap,
  onSeeIn3D,
  onReprint,
  onDuplicate,
  onLockAlbum,
  onPageOpenChange,
}) => {
  const [keeps, setKeeps] = useState<Keep[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Keep | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);
  const [modalFilename, setModalFilename] = useState('kept.jpg');
  const [albumView, setAlbumView] = useState<'2d' | '3d'>('2d');
  const [undoKeep, setUndoKeep] = useState<Keep | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [noteValue, setNoteValue] = useState('');
  const [albumName, setAlbumNameState] = useState(() => getAlbumName());
  const [albumNameDraft, setAlbumNameDraft] = useState(() => getAlbumName());
  const [showCare, setShowCare] = useState(false);
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [firstRun, setFirstRun] = useState(false);
  const [pendingReceive, setPendingReceive] = useState<{ kind: 'page' | 'album'; keeps: Keep[] } | null>(null);
  const [pinDraft, setPinDraft] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinReady, setPinReady] = useState(() => hasAlbumPin());
  const [bookOpen, setBookOpen] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const [yearOpen, setYearOpen] = useState<number | null>(null);
  const [pairOpen, setPairOpen] = useState(false);
  const [undoPartner, setUndoPartner] = useState<Keep | null>(null);
  const [fromOnThisDay, setFromOnThisDay] = useState(false);
  const [onThisDayListOpen, setOnThisDayListOpen] = useState(false);
  const [asideListOpen, setAsideListOpen] = useState(false);
  const [asidePinDraft, setAsidePinDraft] = useState('');
  const [asidePinError, setAsidePinError] = useState<string | null>(null);
  const [asideUnlocked, setAsideUnlocked] = useState(false);
  const [reminderPrefs, setReminderPrefs] = useState(() => getQuietReminderPrefs());
  const [reminderTime, setReminderTime] = useState(() => reminderTimeValue());
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const carePanelRef = useRef<HTMLDivElement>(null);

  const refresh = async () => {
    const next = await listKeeps();
    setKeeps(next);
    setSelected((current) => (current ? next.find((keep) => keep.id === current.id) || null : null));
  };

  useEffect(() => {
    let cancelled = false;
    listKeeps()
      .then((next) => {
        if (!cancelled) setKeeps(next);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      setFirstRun(!localStorage.getItem(FIRST_RUN_KEY));
    } catch {
      setFirstRun(false);
    }
  }, []);

  useEffect(() => {
    if (keeps.length === 0) return;
    try {
      if (!localStorage.getItem(INSTALL_HINT_KEY)) setShowInstallHint(true);
      localStorage.setItem(FIRST_RUN_KEY, '1');
      setFirstRun(false);
    } catch {
      // Ignore storage issues.
    }
  }, [keeps.length]);

  const living = useMemo(() => livingKeeps(keeps), [keeps]);
  const aside = useMemo(() => asideKeeps(keeps), [keeps]);

  const months = useMemo(() => {
    const map = new Map<string, string>();
    living.forEach((keep) => map.set(monthKey(keep.createdAt), monthLabel(keep.createdAt)));
    return Array.from(map.entries());
  }, [living]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return living.filter((keep) => {
      const haystack = `${keep.memoryTitle} ${keep.lookName} ${keep.note || ''} ${keep.backNote || ''} ${keep.displayDate || ''} ${monthLabel(keep.createdAt)}`.toLowerCase();
      const matchesQuery = !q || haystack.includes(q);
      const matchesMonth = !monthFilter || monthKey(keep.createdAt) === monthFilter;
      return matchesQuery && matchesMonth;
    });
  }, [living, query, monthFilter]);

  const onThisDayPages = useMemo(() => findOnThisDayPages(living), [living]);
  const onThisDay = onThisDayPages[0] || null;
  const onThisDayByYear = useMemo(() => {
    const groups = new Map<number, Keep[]>();
    onThisDayPages.forEach((keep) => {
      const year = yearOf(keep.createdAt);
      const list = groups.get(year) || [];
      list.push(keep);
      groups.set(year, list);
    });
    return Array.from(groups.entries()).sort((a, b) => b[0] - a[0]);
  }, [onThisDayPages]);
  const openAgain = useMemo(() => {
    const found = findOpenAgain(living);
    if (!found || found.label === 'On this day') return null;
    return found;
  }, [living]);
  const weekKeeps = useMemo(() => keepsFromThisWeek(living), [living]);
  const lastSevenDays = useMemo(() => keepsFromLastSevenDays(living), [living]);
  const isSunday = new Date().getDay() === 0;
  const showWeekRecap = isSunday && weekKeeps.length >= 3;
  const prompt = todaysPrompt();
  const printMonthKey = monthFilter || (living[0] ? monthKey(living[0].createdAt) : null);
  const boundYears = useMemo(() => yearsReadyToBind(living), [living]);
  const selectedPartner = selected ? partnerOf(keeps, selected) : null;
  const unpairedPages = selected
    ? living.filter((keep) => keep.id !== selected.id && !keep.pairId)
    : [];
  const overlayOpen = Boolean(selected || bookOpen || monthOpen || yearOpen || pairOpen || onThisDayListOpen || asideListOpen);
  const placesLeft = Math.max(0, MAX_KEEPS - keeps.length);
  const monthViewKey = defaultMonthKey(living);

  const openKeep = (keep: Keep, fromDay = false) => {
    setFromOnThisDay(fromDay);
    setOnThisDayListOpen(false);
    setSelected(keep);
  };

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3200);
  };

  useEffect(() => {
    setRenameValue(selected?.memoryTitle || '');
    setNoteValue(selected?.note || '');
    onPageOpenChange(overlayOpen);
  }, [selected, overlayOpen, onPageOpenChange]);

  useEffect(() => {
    if (!showCare) return;
    carePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [showCare]);

  const closeOpenedPage = () => {
    setSelected(null);
    setFromOnThisDay(false);
  };

  const handleBackup = async () => {
    const result = await downloadAlbumCopy();
    if (result === 'empty') {
      showNotice('Keep a page first, then save a copy of the album.');
      return;
    }
    showNotice('Album copy downloaded. Keep that file somewhere safe.');
  };

  const handlePassAlbum = async () => {
    const current = await listKeeps();
    if (current.length === 0) {
      showNotice('Keep a page first, then you can pass the album.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(buildAlbumBackup(current))], { type: 'application/json' });
    triggerBlobDownload(blob, `kept-album-for-a-friend-${stamp}.json`);
    showNotice('Album file downloaded. Send that file to one person.');
  };

  const handlePassPage = (keep: Keep) => {
    const blob = new Blob([JSON.stringify(buildPagePass(keep))], { type: 'application/json' });
    triggerBlobDownload(blob, `kept-page-${keep.id.slice(-6)}.json`);
    showNotice('Page file downloaded. Send that file to one person.');
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const incoming = parseKeptFile(await file.text());
      setPendingReceive(incoming);
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not open that file.');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const confirmReceive = async () => {
    if (!pendingReceive) return;
    try {
      const result = await importKeeps(pendingReceive.keeps);
      await refresh();
      if (result.added === 0 && result.full) {
        showNotice(`This album holds ${MAX_KEEPS} pages. Save a copy, then remove a page before keeping another.`);
      } else if (result.added === 0) {
        showNotice('Those pages are already in this album.');
      } else if (result.full) {
        showNotice(`Kept ${result.added} ${result.added === 1 ? 'page' : 'pages'}. The album is full, so the rest stayed out.`);
      } else if (pendingReceive.kind === 'page') {
        showNotice('Page kept in this album.');
      } else {
        showNotice(`Opened ${result.added} ${result.added === 1 ? 'page' : 'pages'} into this album.`);
      }
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not keep that file.');
    } finally {
      setPendingReceive(null);
    }
  };

  const handlePrintMonth = async () => {
    if (!printMonthKey) {
      showNotice('Keep a page first, then print a month.');
      return;
    }
    try {
      const sheets = await renderMonthAlbum(living, printMonthKey);
      for (let i = 0; i < sheets.length; i++) {
        const blob = await canvasToBlob(sheets[i], 'image/jpeg', 0.92);
        triggerBlobDownload(blob, `kept-month-${printMonthKey}-${i + 1}.jpg`);
      }
      showNotice('Month album downloaded. Print those pages if you want a paper copy.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not print that month.');
    }
  };

  const handleSetPin = async () => {
    try {
      if (pinDraft !== pinConfirm) {
        showNotice('Those PINs do not match.');
        return;
      }
      await setAlbumPin(pinDraft);
      setPinReady(true);
      setPinDraft('');
      setPinConfirm('');
      showNotice('Album PIN is on. Hide the album when you step away.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not set that PIN.');
    }
  };

  const handleClearPin = async () => {
    try {
      await clearAlbumPin(pinDraft);
      setPinReady(false);
      setPinDraft('');
      setPinConfirm('');
      showNotice('Album PIN is off.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not turn the PIN off.');
    }
  };

  const reprintJournalIfNeeded = async (keep: Keep, note: string) => {
    if (keep.layoutId !== 'journal-page' || !keep.photos || keep.photos.length === 0) {
      return keep.imageDataUrl;
    }
    const canvas = await renderCompositionToCanvas(
      keep.photos,
      buildPageConfig(keep.layoutId, keep.memoryTitle, keep.showDateStamp ?? true, keep.createdAt, note),
      [],
      []
    );
    return canvas.toDataURL('image/jpeg', 0.92);
  };

  const handleRename = async () => {
    if (!selected) return;
    const nextTitle = renameValue.trim();
    if (!nextTitle || nextTitle === selected.memoryTitle) return;
    const imageDataUrl = await reprintJournalIfNeeded({ ...selected, memoryTitle: nextTitle }, selected.note || '');
    const updated = await updateKeep(selected.id, { memoryTitle: nextTitle, imageDataUrl });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('Page renamed.');
  };

  const handleNote = async () => {
    if (!selected) return;
    const nextNote = noteValue.trim();
    if (nextNote === (selected.note || '')) return;
    const imageDataUrl = await reprintJournalIfNeeded(selected, nextNote);
    const updated = await updateKeep(selected.id, { note: nextNote, imageDataUrl });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('Note kept on this page.');
  };

  const handlePin = async () => {
    if (!selected) return;
    const updated = await pinKeep(selected.id);
    if (!updated) return;
    await refresh();
    showNotice(updated.pinned ? 'This page stays in front.' : 'This page is back in date order.');
  };

  const handleAlbumName = () => {
    setAlbumName(albumNameDraft);
    setAlbumNameState(getAlbumName());
    showNotice(getAlbumName() ? 'Album name kept on this device.' : 'Album name cleared.');
  };

  const handleDownload = async (keep: Keep) => {
    const response = await fetch(keep.imageDataUrl);
    const blob = await response.blob();
    const filename = `kept-${keep.id.slice(-6)}.jpg`;
    const result = await saveOrDownloadImage({
      blob,
      dataUrl: keep.imageDataUrl,
      filename,
      title: keep.memoryTitle,
      text: `${keep.lookName} · Kept`,
      onOpenFallbackModal: (url, name) => {
        setModalImageUrl(url);
        setModalFilename(name);
        setSaveModalOpen(true);
      },
    });
    if (result.success && result.action !== 'modal') {
      showNotice(result.message || (isIOS() ? 'Saved to Photos.' : 'Downloaded.'));
    }
  };

  const handleShare = async (keep: Keep) => {
    const response = await fetch(keep.imageDataUrl);
    const blob = await response.blob();
    const result = await saveOrDownloadImage({
      blob,
      dataUrl: keep.imageDataUrl,
      filename: `kept-${keep.id.slice(-6)}.jpg`,
      title: keep.memoryTitle,
      text: shareCaption(keep.memoryTitle, 'page'),
      onOpenFallbackModal: (url, name) => {
        setModalImageUrl(url);
        setModalFilename(name);
        setSaveModalOpen(true);
      },
    });
    if (result.success && result.action !== 'modal') {
      showNotice(result.message || 'Ready to share.');
    }
  };

  const handleStory = async (keep: Keep) => {
    const canvas = await renderStoryFromImage(keep.imageDataUrl, {
      title: keep.memoryTitle,
      productName: 'Kept',
    });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    const result = await saveOrDownloadImage({
      blob,
      dataUrl,
      filename: `kept-story-${keep.id.slice(-6)}.jpg`,
      title: keep.memoryTitle,
      text: shareCaption(keep.memoryTitle, 'story'),
      onOpenFallbackModal: (url, name) => {
        setModalImageUrl(url);
        setModalFilename(name);
        setSaveModalOpen(true);
      },
    });
    if (result.success && result.action !== 'modal') {
      showNotice(result.message || 'Story is ready.');
    }
  };

  const handleDelete = async (keep: Keep) => {
    const partner = await deleteKeep(keep.id);
    if (selected?.id === keep.id) closeOpenedPage();
    setPairOpen(false);
    setUndoKeep(keep);
    setUndoPartner(partner);
    await refresh();
    setNotice('Page removed.');
    window.setTimeout(() => {
      setUndoKeep((current) => (current?.id === keep.id ? null : current));
      setUndoPartner((current) => (current && partner && current.id === partner.id ? null : current));
      setNotice((current) => (current === 'Page removed.' ? null : current));
    }, 12000);
  };

  const handleUndoDelete = async () => {
    if (!undoKeep) return;
    try {
      await restoreKeep(undoKeep, undoPartner);
      setUndoKeep(null);
      setUndoPartner(null);
      await refresh();
      showNotice('Page is back in your album.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not put that page back.');
    }
  };

  const handleSaveBackNote = async (note: string) => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { backNote: note });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('Longer note kept on the back of this page.');
  };

  const handleSwapPhotos = async (fromIndex: number, toIndex: number) => {
    if (!selected) return;
    try {
      const reprinted = await reprintAfterSwap(selected, fromIndex, toIndex);
      const updated = await updateKeep(selected.id, {
        photos: reprinted.photos,
        imageDataUrl: reprinted.imageDataUrl,
      });
      if (!updated) return;
      setSelected(updated);
      await refresh();
      showNotice('Photos swapped. This page was reprinted.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not swap those photos.');
    }
  };

  const handleSaveVoice = async (dataUrl: string, mime: string) => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { voiceDataUrl: dataUrl, voiceMime: mime });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('Voice kept with this page.');
  };

  const handleRemoveVoice = async () => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { voiceDataUrl: '', voiceMime: '' });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('Voice removed from this page.');
  };

  const handlePair = async (otherId: string) => {
    if (!selected) return;
    try {
      const paired = await pairKeeps(selected.id, otherId);
      if (!paired) return;
      await refresh();
      setSelected(paired.first);
      setPairOpen(true);
      showNotice('These two pages are kept as one memory.');
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'Could not pair those pages.');
    }
  };

  const handleUnpair = async () => {
    if (!selected && !pairOpen) return;
    const id = selected?.id || keeps.find((keep) => keep.pairId)?.id;
    if (!id) return;
    await unpairKeep(selected?.id || id);
    setPairOpen(false);
    await refresh();
    showNotice('Those pages are unpaired.');
  };

  const handleDontBringBack = async () => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { dontBringBack: true });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('This page stays in the album. It will not come back on this day.');
  };

  const handleAllowBack = async () => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { dontBringBack: false });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('This page can come back on this day.');
  };

  const handlePutAside = async () => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { putAside: true });
    if (!updated) return;
    closeOpenedPage();
    setBookOpen(false);
    setPairOpen(false);
    await refresh();
    showNotice('This page is put aside. It stays on this device.');
  };

  const handleBringBack = async () => {
    if (!selected) return;
    const updated = await updateKeep(selected.id, { putAside: false });
    if (!updated) return;
    setSelected(updated);
    await refresh();
    showNotice('This page is back in the album.');
  };

  const openAsideList = () => {
    setAsidePinDraft('');
    setAsidePinError(null);
    if (pinReady) {
      setAsideUnlocked(false);
      setAsideListOpen(true);
      return;
    }
    setAsideUnlocked(true);
    setAsideListOpen(true);
  };

  const confirmAsidePin = async () => {
    const ok = await unlockAlbum(asidePinDraft);
    if (!ok) {
      setAsidePinError('That PIN does not match.');
      return;
    }
    setAsideUnlocked(true);
    setAsidePinDraft('');
    setAsidePinError(null);
  };

  const handleReminderToggle = async () => {
    if (reminderPrefs.enabled) {
      const next = setQuietReminderPrefs({ ...reminderPrefs, enabled: false });
      setReminderPrefs(next);
      refreshQuietReminderWatch();
      showNotice('The quiet reminder is off.');
      return;
    }
    const permission = await askReminderPermission();
    const next = setQuietReminderPrefs({ ...reminderPrefs, enabled: true });
    setReminderPrefs(next);
    refreshQuietReminderWatch();
    if (permission === 'granted') {
      showNotice('A quiet reminder is on for the time you chose.');
    } else {
      showNotice('The daily prompt still appears when the album is opened.');
    }
  };

  const handleReminderTime = (value: string) => {
    setReminderTime(value);
    const parsed = parseReminderTime(value);
    const next = setQuietReminderPrefs({ ...reminderPrefs, ...parsed });
    setReminderPrefs(next);
    refreshQuietReminderWatch();
  };

  const dismissInstallHint = () => {
    setShowInstallHint(false);
    try {
      localStorage.setItem(INSTALL_HINT_KEY, '1');
    } catch {
      // Ignore.
    }
  };

  const onThisDayBlock =
    living.length > 0 && onThisDayPages.length === 1 && onThisDay ? (
      <button
        type="button"
        onClick={() => openKeep(onThisDay, true)}
        className="card-paper p-3 flex items-center gap-3 text-left cursor-pointer"
      >
        <img
          src={onThisDay.imageDataUrl}
          alt=""
          className="w-24 h-[7.5rem] sm:w-20 sm:h-24 object-cover rounded-[10px] bg-[#E8DDD4]"
        />
        <div>
          <p className="text-xs text-[#6F6560]">On this day</p>
          <p className="font-serif text-lg text-[#2A2422]">{onThisDay.memoryTitle}</p>
          <p className="text-xs text-[#6F6560]">{displayDate(onThisDay.createdAt)}</p>
        </div>
      </button>
    ) : living.length > 0 && onThisDayPages.length > 1 ? (
      <button
        type="button"
        onClick={() => setOnThisDayListOpen(true)}
        className="card-paper p-3 flex items-center gap-3 text-left cursor-pointer"
      >
        <img
          src={onThisDayPages[0].imageDataUrl}
          alt=""
          className="w-24 h-[7.5rem] sm:w-20 sm:h-24 object-cover rounded-[10px] bg-[#E8DDD4]"
        />
        <div>
          <p className="text-xs text-[#6F6560]">On this day</p>
          <p className="font-serif text-lg text-[#2A2422]">
            {onThisDayPages.length} pages from this day
          </p>
          <p className="text-xs text-[#6F6560]">Open the list by year</p>
        </div>
      </button>
    ) : null;

  const receiveCopy =
    pendingReceive?.kind === 'page'
      ? {
          title: 'Someone passed you a page',
          body: `${pendingReceive.keeps[0]?.memoryTitle || 'A page'} can be kept in this album. No account is needed.`,
          action: 'Keep this page',
        }
      : {
          title: 'Someone passed you an album',
          body: `${pendingReceive?.keeps.length || 0} ${(pendingReceive?.keeps.length || 0) === 1 ? 'page' : 'pages'} can be kept in this album. No account is needed.`,
          action: 'Keep these pages',
        };

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 sm:py-7 flex flex-col gap-5 text-[#2A2422]">
      <input
        ref={restoreInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => handleRestoreFile(e.target.files?.[0])}
      />

      <div className={overlayOpen ? 'hidden' : 'contents'}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#2A2422] break-words">{albumName || 'Album'}</h1>
          <p className="text-sm text-[#6F6560] mt-1">
            {living.length === 0
              ? keeps.length === 0
                ? 'Make a page from a real moment. It stays on this device.'
                : 'Pages put aside are in Album care.'
              : `${living.length} ${living.length === 1 ? 'page' : 'pages'} kept here.`}
          </p>
        </div>
        {keeps.length > 0 && (
          <button type="button" onClick={() => setShowCare((v) => !v)} className="btn-text text-sm">
            Album care
          </button>
        )}
      </div>

      {living.length > 0 && !overlayOpen && filtered.length > 0 && (
        <div className="inline-flex items-center bg-[#EFE6DC] p-1 rounded-[12px] self-start">
          <button
            type="button"
            onClick={() => setAlbumView('2d')}
            className={`chip ${albumView === '2d' ? 'chip-active' : ''}`}
          >
            Cards
          </button>
          <button
            type="button"
            onClick={() => setAlbumView('3d')}
            className={`chip ${albumView === '3d' ? 'chip-active' : ''}`}
          >
            Stand-up
          </button>
        </div>
      )}

      {notice && !overlayOpen && (
        <div className="flex items-center justify-center gap-3 text-center text-sm text-[#2A2422] bg-[#E7C8C4]/50 py-2 px-3 rounded-[12px]">
          <p>{notice}</p>
          {undoKeep && notice === 'Page removed.' && (
            <button type="button" onClick={handleUndoDelete} className="underline underline-offset-2 cursor-pointer">
              Undo
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="py-20 flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#E7C8C4] border-t-[#2A2422] animate-spin" />
          <p className="text-sm text-[#6F6560]">Opening your album…</p>
        </div>
      ) : living.length === 0 && keeps.length === 0 ? (
        <div className="card-paper p-8 sm:p-10 text-center flex flex-col items-center gap-4">
          <div className="flex items-end justify-center gap-2 mb-1">
            {[0, 2, 1].map((seed, idx) => (
              <div
                key={seed}
                className="w-16 sm:w-20 bg-[#FFFCF8] p-1 pb-2 rounded-[10px] shadow-paper border border-[#2A2422]/10"
                style={{ transform: `rotate(${idx === 0 ? -6 : idx === 2 ? 5 : 0}deg)` }}
              >
                <img src={createSamplePhoto(seed)} alt="" className="w-full aspect-[4/5] object-cover rounded-[8px]" />
              </div>
            ))}
          </div>
          <p className="font-serif text-2xl text-[#2A2422]">Your album is empty</p>
          <p className="text-sm text-[#6F6560] max-w-sm">
            Three steps: make a page, keep it, open it later. Nothing is uploaded.
          </p>
          <p className="font-serif text-lg text-[#2A2422]">{prompt}</p>
          <button type="button" onClick={onMakeTodayPage} className="btn-secondary">
            Make this page
          </button>
          {firstRun && (
            <ol className="text-left text-sm text-[#6F6560] space-y-1 max-w-sm">
              <li>1. Use sample photos, or take your own.</li>
              <li>2. Name the page and keep it.</li>
              <li>3. Open it again from this album.</li>
            </ol>
          )}
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button onClick={onUseSample} className="btn-primary">
              Use sample photos
            </button>
          </div>
          <button type="button" onClick={onTogether} className="btn-text text-sm">
            Two of us
          </button>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="text-sm text-[#6F6560] underline underline-offset-2 cursor-pointer"
          >
            Receive a page or album
          </button>
        </div>
      ) : living.length === 0 ? (
        <div className="card-paper p-8 text-center text-sm text-[#6F6560]">
          Pages put aside are in Album care. They stay on this device.
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-paper p-8 text-center text-sm text-[#6F6560]">No pages match that search.</div>
      ) : !overlayOpen ? (
        <AlbumGallery keeps={filtered} view={albumView} onOpen={openKeep} belowFeatured={onThisDayBlock} />
      ) : null}

      {filtered.length === 0 && onThisDayBlock}

      <div className="flex flex-col gap-5">
      {prompt && !overlayOpen && keeps.length > 0 && (
        <div className="card-paper p-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs text-[#6F6560]">Today</p>
            <p className="font-serif text-xl text-[#2A2422] mt-1">{prompt}</p>
          </div>
          <button type="button" onClick={onMakeTodayPage} className="btn-secondary text-sm self-start sm:self-auto">
            Make this page
          </button>
        </div>
      )}

      {showWeekRecap && (
        <button
          type="button"
          onClick={() => onOpenRecap(weekKeeps.slice(0, 6).map((keep) => keep.id))}
          className="card-paper p-4 text-left cursor-pointer"
        >
          <p className="text-xs text-[#6F6560]">Sunday recap</p>
          <p className="font-serif text-xl text-[#2A2422] mt-1">
            {weekKeeps.length} pages kept. Make the Sunday recap.
          </p>
        </button>
      )}

      {lastSevenDays.length > 0 && !overlayOpen && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-[#6F6560]">This week</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {lastSevenDays.map((keep) => (
              <button
                key={keep.id}
                type="button"
                onClick={() => openKeep(keep)}
                className="shrink-0 w-[148px] sm:w-[104px] text-left cursor-pointer"
              >
                <img
                  src={keep.imageDataUrl}
                  alt=""
                  className="w-full aspect-[4/5] object-cover rounded-[10px] bg-[#E8DDD4] border border-[#2A2422]/10"
                />
                <p className="mt-1 text-[11px] leading-snug text-[#2A2422] line-clamp-2 break-words">{keep.memoryTitle}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {openAgain && (
        <button
          type="button"
          onClick={() => openKeep(openAgain.keep)}
          className="card-paper p-3 flex items-center gap-3 text-left cursor-pointer"
        >
          <img
            src={openAgain.keep.imageDataUrl}
            alt=""
            className="w-24 h-[7.5rem] sm:w-16 sm:h-20 object-cover rounded-[10px] bg-[#E8DDD4]"
          />
          <div>
            <p className="text-xs text-[#6F6560]">{openAgain.label}</p>
            <p className="font-serif text-lg text-[#2A2422]">{openAgain.keep.memoryTitle}</p>
            <p className="text-xs text-[#6F6560]">{displayDate(openAgain.keep.createdAt)}</p>
          </div>
        </button>
      )}
      </div>

      {living.length > 0 && !overlayOpen && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {monthViewKey && (
              <button type="button" onClick={() => setMonthOpen(true)} className="btn-secondary text-sm">
                This month
              </button>
            )}
            <button type="button" onClick={() => setBookOpen(true)} className="btn-secondary text-sm">
              Open as a book
            </button>
            {boundYears.map((year) => (
              <button
                key={year}
                type="button"
                onClick={() => setYearOpen(year)}
                className="btn-secondary text-sm"
              >
                {year}, bound
              </button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="relative flex-1">
              <Search className="w-4 h-4 text-[#6F6560] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a page or month"
                className="w-full pl-9 pr-3 py-2.5 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-sm focus:outline-none"
              />
            </label>
          </div>
          {months.length > 1 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setMonthFilter(null)}
                className={`chip ${!monthFilter ? 'chip-active' : ''}`}
              >
                All months
              </button>
              {months.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMonthFilter(monthFilter === key ? null : key)}
                  className={`chip ${monthFilter === key ? 'chip-active' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {keeps.length >= MAX_KEEPS - 8 && (
        <div className="text-sm text-[#9C3D3D] card-paper px-4 py-3 flex flex-col gap-3">
          <p>
            {placesLeft === 0
              ? `This album holds ${MAX_KEEPS} pages. Keep a copy, then remove a page before keeping another. Pages already kept stay on this device.`
              : `${placesLeft} ${placesLeft === 1 ? 'place' : 'places'} left in this album. Pages live only on this device. Keep a copy before it fills.`}
          </p>
          <button type="button" onClick={() => handleBackup().catch(() => undefined)} className="btn-secondary text-sm self-start">
            Keep a copy
          </button>
        </div>
      )}

      {showInstallHint && (
        <div className="card-paper p-4 flex items-start justify-between gap-3">
          <p className="text-sm text-[#6F6560]">
            Add Kept to your home screen if you want the album one tap away.
          </p>
          <button type="button" onClick={dismissInstallHint} className="btn-text text-sm shrink-0">
            Close
          </button>
        </div>
      )}

      {showCare && (
        <div ref={carePanelRef} className="card-paper p-4 flex flex-col gap-4">
          <p className="text-sm text-[#6F6560]">
            Pages live in this browser. Keep a copy if you want to bring them back later.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={albumNameDraft}
              onChange={(e) => setAlbumNameDraft(e.target.value.slice(0, 40))}
              placeholder="Name this album"
              aria-label="Album name"
              className="flex-1 px-3 py-2.5 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-sm focus:outline-none"
            />
            <button type="button" onClick={handleAlbumName} className="btn-secondary text-sm">
              Save album name
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleBackup} className="btn-secondary text-sm">
              <Archive className="w-4 h-4" />
              Keep a copy
            </button>
            <button type="button" onClick={handlePassAlbum} className="btn-secondary text-sm">
              Pass this album
            </button>
            <button type="button" onClick={() => restoreInputRef.current?.click()} className="btn-secondary text-sm">
              <Upload className="w-4 h-4" />
              Receive a file
            </button>
            <button type="button" onClick={handlePrintMonth} className="btn-secondary text-sm">
              Print this month
            </button>
            <button
              type="button"
              onClick={() => {
                if (!pinReady) {
                  showNotice('Set a PIN first, then hide the album.');
                  return;
                }
                onLockAlbum();
              }}
              className="btn-secondary text-sm"
            >
              <Lock className="w-4 h-4" />
              Hide album
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-[#2A2422]">{pinReady ? 'Album PIN is on' : 'Set a PIN for this album'}</p>
            <p className="text-sm text-[#6F6560]">The PIN stays on this device. There is no account.</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 8))}
                inputMode="numeric"
                placeholder={pinReady ? 'Current PIN' : '4 to 8 numbers'}
                aria-label="Album PIN"
                className="flex-1 px-3 py-2.5 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-sm focus:outline-none"
              />
              {!pinReady && (
                <input
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  inputMode="numeric"
                  placeholder="Repeat PIN"
                  aria-label="Repeat album PIN"
                  className="flex-1 px-3 py-2.5 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-sm focus:outline-none"
                />
              )}
              {pinReady ? (
                <button type="button" onClick={handleClearPin} className="btn-secondary text-sm">
                  Turn PIN off
                </button>
              ) : (
                <button type="button" onClick={handleSetPin} className="btn-primary text-sm">
                  Save PIN
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-[#2A2422]">Pages put aside</p>
            <p className="text-sm text-[#6F6560]">
              {aside.length === 0
                ? 'No pages are put aside.'
                : `${aside.length} ${aside.length === 1 ? 'page stays' : 'pages stay'} on this device.`}
            </p>
            <button type="button" onClick={openAsideList} className="btn-secondary text-sm self-start">
              Pages put aside
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-[#2A2422]">A quiet reminder</p>
            <p className="text-sm text-[#6F6560]">
              Off unless you turn it on. One notice a day, using today’s prompt. No streak.
            </p>
            <label className="flex items-center gap-2 text-sm text-[#2A2422]">
              <input
                type="checkbox"
                checked={reminderPrefs.enabled}
                onChange={() => {
                  handleReminderToggle().catch(() => undefined);
                }}
              />
              Remind me to keep a page
            </label>
            <label className="flex flex-col gap-1 text-sm text-[#6F6560]">
              Time
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => handleReminderTime(e.target.value)}
                aria-label="Reminder time"
                className="px-3 py-2.5 rounded-[12px] bg-[#FFFCF8] border border-[#2A2422]/10 text-sm text-[#2A2422] focus:outline-none"
              />
            </label>
            {!canUseNotifications() && (
              <p className="text-sm text-[#6F6560]">
                This browser cannot notify. The daily prompt still appears when the album is opened.
              </p>
            )}
          </div>
        </div>
      )}

      {living.length > 0 && !overlayOpen && (
        <div className="flex flex-col sm:flex-row gap-2">
          <button onClick={onTogether} className="btn-secondary w-full sm:w-auto">
            Two of us
          </button>
        </div>
      )}
      </div>

      {bookOpen && (
        <AlbumBook
          keeps={living}
          albumName={albumName}
          onBack={() => setBookOpen(false)}
          onAskActions={(keep) => openKeep(keep)}
          notice={selected ? null : notice}
        />
      )}

      {monthOpen && monthViewKey && (
        <MonthAlbum
          keeps={living}
          initialMonthKey={monthFilter || monthViewKey}
          onBack={() => setMonthOpen(false)}
          onOpenPage={(keep) => {
            setMonthOpen(false);
            openKeep(keep);
          }}
        />
      )}

      {yearOpen && (
        <YearBook keeps={living} year={yearOpen} onBack={() => setYearOpen(null)} />
      )}

      {pairOpen && selected && selectedPartner && (
        <PairSpread
          first={selected}
          second={selectedPartner}
          onBack={() => {
            setPairOpen(false);
            setSelected(null);
          }}
          onUnpair={handleUnpair}
          onOpenPage={(keep) => {
            setPairOpen(false);
            openKeep(keep);
          }}
          notice={notice}
        />
      )}

      {selected && !pairOpen && (
        <OpenedPage
          keep={selected}
          partner={selectedPartner}
          unpairedPages={unpairedPages}
          renameValue={renameValue}
          noteValue={noteValue}
          onRenameValue={setRenameValue}
          onNoteValue={setNoteValue}
          onRename={handleRename}
          onNote={handleNote}
          onClose={closeOpenedPage}
          onDownload={() => handleDownload(selected)}
          onShare={() => handleShare(selected)}
          onDelete={() => handleDelete(selected)}
          onReprint={() => {
            onReprint(selected);
            setSelected(null);
            setBookOpen(false);
          }}
          onDuplicate={() => {
            onDuplicate(selected);
            setSelected(null);
            setBookOpen(false);
          }}
          onStory={() => handleStory(selected)}
          onPass={() => handlePassPage(selected)}
          onSeeIn3D={() => {
            onSeeIn3D(selected);
            setSelected(null);
            setBookOpen(false);
          }}
          onPin={handlePin}
          onSaveBackNote={handleSaveBackNote}
          onSwapPhotos={handleSwapPhotos}
          onSaveVoice={handleSaveVoice}
          onRemoveVoice={handleRemoveVoice}
          onPair={handlePair}
          onUnpair={handleUnpair}
          onOpenTogether={() => setPairOpen(true)}
          onDontBringBack={handleDontBringBack}
          onAllowBack={handleAllowBack}
          onPutAside={handlePutAside}
          onBringBack={handleBringBack}
          fromOnThisDay={fromOnThisDay}
          notice={notice}
        />
      )}

      {onThisDayListOpen && (
        <div className="fixed inset-0 z-[58] bg-[#F6F1EA] overflow-y-auto">
          <div className="max-w-lg mx-auto px-4 py-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => setOnThisDayListOpen(false)} className="btn-secondary text-sm">
                Back to album
              </button>
              <p className="text-xs text-[#6F6560]">On this day</p>
            </div>
            <h2 className="font-serif text-3xl text-[#2A2422]">{onThisDayPages.length} pages from this day</h2>
            {onThisDayByYear.map(([year, pages]) => (
              <div key={year} className="flex flex-col gap-2">
                <p className="text-xs text-[#6F6560]">{year}</p>
                {pages.map((keep) => (
                  <button
                    key={keep.id}
                    type="button"
                    onClick={() => openKeep(keep, true)}
                    className="card-paper p-3 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <img src={keep.imageDataUrl} alt="" className="w-24 h-[7.5rem] sm:w-16 sm:h-20 object-cover rounded-[10px] bg-[#E8DDD4]" />
                    <div>
                      <p className="font-serif text-lg text-[#2A2422]">{keep.memoryTitle}</p>
                      <p className="text-xs text-[#6F6560]">{displayDate(keep.createdAt)}</p>
                    </div>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {asideListOpen && (
        <div className="fixed inset-0 z-[58] bg-[#F6F1EA] overflow-y-auto">
          <div className="max-w-lg mx-auto px-4 py-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setAsideListOpen(false);
                  setAsideUnlocked(false);
                  setAsidePinDraft('');
                  setAsidePinError(null);
                }}
                className="btn-secondary text-sm"
              >
                Back to album
              </button>
              <p className="text-xs text-[#6F6560]">Pages put aside</p>
            </div>
            {pinReady && !asideUnlocked ? (
              <div className="card-paper p-5 flex flex-col gap-3">
                <h2 className="font-serif text-2xl text-[#2A2422]">Pages put aside</h2>
                <p className="text-sm text-[#6F6560]">Enter the album PIN to open this list. It stays on this device.</p>
                <input
                  value={asidePinDraft}
                  onChange={(e) => setAsidePinDraft(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Album PIN for pages put aside"
                  className="w-full px-3 py-3 rounded-[12px] border border-[#2A2422]/10 bg-[#FFFCF8] font-serif text-2xl tracking-[0.3em] focus:outline-none"
                />
                {asidePinError && <p className="text-sm text-[#9C3D3D]">{asidePinError}</p>}
                <button type="button" onClick={() => confirmAsidePin().catch(() => undefined)} className="btn-primary">
                  Open list
                </button>
              </div>
            ) : (
              <>
                <h2 className="font-serif text-3xl text-[#2A2422]">Pages put aside</h2>
                {aside.length === 0 ? (
                  <p className="text-sm text-[#6F6560]">No pages are put aside.</p>
                ) : (
                  aside.map((keep) => (
                    <button
                      key={keep.id}
                      type="button"
                      onClick={() => {
                        setAsideListOpen(false);
                        openKeep(keep);
                      }}
                      className="card-paper p-3 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <img src={keep.imageDataUrl} alt="" className="w-24 h-[7.5rem] sm:w-16 sm:h-20 object-cover rounded-[10px] bg-[#E8DDD4]" />
                      <div>
                        <p className="font-serif text-lg text-[#2A2422]">{keep.memoryTitle}</p>
                        <p className="text-xs text-[#6F6560]">{displayDate(keep.createdAt)}</p>
                      </div>
                    </button>
                  ))
                )}
              </>
            )}
          </div>
        </div>
      )}


      {pendingReceive && (
        <div className="fixed inset-0 z-[70] bg-[#2A2422]/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md card-paper p-5 flex flex-col gap-3">
            <h2 className="font-serif text-2xl text-[#2A2422]">{receiveCopy.title}</h2>
            <p className="text-sm text-[#6F6560]">{receiveCopy.body}</p>
            {pendingReceive.keeps[0] && (
              <img
                src={pendingReceive.keeps[0].imageDataUrl}
                alt=""
                className="w-full max-h-64 object-contain rounded-[12px] bg-white"
              />
            )}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button type="button" onClick={() => setPendingReceive(null)} className="btn-secondary">
                Not now
              </button>
              <button type="button" onClick={confirmReceive} className="btn-primary">
                {receiveCopy.action}
              </button>
            </div>
          </div>
        </div>
      )}

      <SaveToPhotosModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        imageUrl={modalImageUrl}
        filename={modalFilename}
      />
    </div>
  );
};
