import React, { useEffect, useState } from 'react';
import { CapturedPhoto, ShotCount } from './types';
import { Navbar } from './components/Navbar';
import { CameraCapture } from './components/CameraCapture';
import { AutoResultsScreen } from './components/AutoResultsScreen';
import { KeepsScreen } from './components/KeepsScreen';
import { SpatialStudio } from './components/SpatialStudio';
import { RecapScreen } from './components/RecapScreen';
import { createSamplePhoto, SAMPLE_SHOTS } from './utils/sampleImages';
import { Keep } from './utils/keeps';
import { hasAlbumPin, isAlbumUnlocked, lockAlbum, unlockAlbum } from './utils/albumLock';
import { todaysPrompt } from './utils/dailyPrompt';

type AppScreen = 'album' | 'camera' | 'page' | 'spatial' | 'recap';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>('album');
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [together, setTogether] = useState(false);
  const [spatialPhotos, setSpatialPhotos] = useState<CapturedPhoto[]>([]);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [albumRefreshKey, setAlbumRefreshKey] = useState(0);
  const [recapIds, setRecapIds] = useState<string[]>([]);
  const [editingKeep, setEditingKeep] = useState<Keep | null>(null);
  const [duplicatingKeep, setDuplicatingKeep] = useState<Keep | null>(null);
  const [suggestedPageName, setSuggestedPageName] = useState('');
  const [albumLocked, setAlbumLocked] = useState(() => hasAlbumPin() && !isAlbumUnlocked());
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pageOpen, setPageOpen] = useState(false);
  const [pendingTodayPage, setPendingTodayPage] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('make') === 'today';
    } catch {
      return false;
    }
  });

  const albumClosed = albumLocked;

  const go = (next: AppScreen) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearSession = () => {
    setPhotos([]);
    setSpatialPhotos([]);
    setTogether(false);
    setEditingKeep(null);
    setDuplicatingKeep(null);
    setSuggestedPageName('');
    setPageOpen(false);
  };

  const startNewPage = (withFriend = false, suggestedName = '') => {
    if (albumClosed) return;
    setTogether(withFriend);
    setPhotos([]);
    setEditingKeep(null);
    setDuplicatingKeep(null);
    setSuggestedPageName(suggestedName);
    setPageOpen(false);
    go('camera');
  };

  const makeTodayPage = () => {
    startNewPage(false, todaysPrompt());
  };

  useEffect(() => {
    if (!pendingTodayPage || albumClosed) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('make');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Ignore URL issues.
    }
    setPendingTodayPage(false);
    makeTodayPage();
  }, [pendingTodayPage, albumClosed]);

  const handleResetSession = () => {
    clearSession();
    setShowResetConfirm(false);
    go('album');
  };

  const openAlbum = () => {
    clearSession();
    setAlbumRefreshKey((n) => n + 1);
    go('album');
  };

  const makeSamplePhotos = (count: ShotCount = 4): CapturedPhoto[] => {
    const samples: CapturedPhoto[] = [];
    for (let i = 0; i < count; i++) {
      const shotMeta = SAMPLE_SHOTS[i % SAMPLE_SHOTS.length];
      samples.push({
        id: `sample_${i}_${Date.now()}`,
        originalDataUrl: createSamplePhoto(i, shotMeta.title, shotMeta.subtitle),
        filterId: 'porcelain',
        filterIntensity: 85,
        timestamp: Date.now(),
      });
    }
    return samples;
  };

  const openSamplePage = (count: ShotCount = 4, keepSuggestedName = false) => {
    if (albumClosed) return;
    setTogether(false);
    setEditingKeep(null);
    setDuplicatingKeep(null);
    if (!keepSuggestedName) setSuggestedPageName('');
    setPhotos(makeSamplePhotos(count));
    go('page');
  };

  const openSpatialFromPhotos = (source: CapturedPhoto[]) => {
    if (albumClosed) return;
    setSpatialPhotos(source);
    go('spatial');
  };

  const openSpatialFromKeep = (keep: Keep) => {
    const source =
      keep.photos && keep.photos.length > 0
        ? keep.photos
        : [
            {
              id: keep.id,
              originalDataUrl: keep.imageDataUrl,
              filterId: keep.lookId || 'original',
              filterIntensity: 85,
              timestamp: keep.createdAt,
            },
          ];
    setSpatialPhotos(source);
    setPageOpen(false);
    go('spatial');
  };

  const reprintKeep = (keep: Keep) => {
    if (!keep.photos || keep.photos.length === 0) return;
    setEditingKeep(keep);
    setDuplicatingKeep(null);
    setSuggestedPageName('');
    setTogether(false);
    setPhotos(keep.photos);
    setPageOpen(false);
    go('page');
  };

  const duplicateKeep = (keep: Keep) => {
    if (albumClosed) return;
    if (!keep.photos || keep.photos.length === 0) return;
    setEditingKeep(null);
    setDuplicatingKeep(keep);
    setSuggestedPageName('');
    setTogether(false);
    setPhotos(keep.photos);
    setPageOpen(false);
    go('page');
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-[#2A2422]">
      <Navbar
        screen={screen}
        hasSession={photos.length > 0 && !editingKeep && !duplicatingKeep}
        albumClosed={albumClosed}
        pageOpen={pageOpen}
        onHome={() => go('album')}
        onNewPage={() => startNewPage(false)}
        onReset={() => setShowResetConfirm(true)}
      />

      <main className="flex-1">
        {screen === 'album' && albumLocked && (
          <div className="max-w-md mx-auto px-4 py-16 flex flex-col gap-4 text-[#2A2422]">
            <h1 className="font-serif text-3xl">Album is locked</h1>
            <p className="text-sm text-[#6F6560]">Enter the PIN for this album. It stays on this device.</p>
            <input
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value.replace(/\D/g, '').slice(0, 8))}
              inputMode="numeric"
              autoComplete="off"
              aria-label="Album PIN"
              className="w-full px-3 py-3 rounded-[12px] border border-[#2A2422]/10 bg-[#FFFCF8] font-serif text-2xl tracking-[0.3em] focus:outline-none"
            />
            {pinError && <p className="text-sm text-[#9C3D3D]">{pinError}</p>}
            <button
              type="button"
              className="btn-primary"
              onClick={async () => {
                const ok = await unlockAlbum(pinValue);
                if (!ok) {
                  setPinError('That PIN does not match.');
                  return;
                }
                setAlbumLocked(false);
                setPinValue('');
                setPinError(null);
              }}
            >
              Open album
            </button>
          </div>
        )}

        {screen === 'album' && !albumLocked && (
          <KeepsScreen
            key={albumRefreshKey}
            onNewPage={() => startNewPage(false)}
            onTogether={() => startNewPage(true)}
            onMakeTodayPage={makeTodayPage}
            onUseSample={() => openSamplePage(4)}
            onOpenRecap={(pageIds) => {
              setRecapIds(pageIds || []);
              go('recap');
            }}
            onSeeIn3D={openSpatialFromKeep}
            onReprint={reprintKeep}
            onDuplicate={duplicateKeep}
            onPageOpenChange={setPageOpen}
            onLockAlbum={() => {
              if (!hasAlbumPin()) return;
              lockAlbum();
              setAlbumLocked(true);
              setPageOpen(false);
            }}
          />
        )}

        {screen === 'camera' && !albumClosed && (
          <CameraCapture
            together={together}
            initialShotCount={together ? 2 : 4}
            onSessionComplete={(capturedPhotos) => {
              setPhotos(capturedPhotos);
              go('page');
            }}
            onUseSamplePhotos={(count) => {
              if (together) {
                setDuplicatingKeep(null);
                setPhotos(makeSamplePhotos(count));
                go('page');
                return;
              }
              openSamplePage(count, true);
            }}
            onBack={() => go('album')}
          />
        )}

        {screen === 'page' && !albumClosed && (
          <AutoResultsScreen
            key={`${editingKeep?.id || 'new'}-${duplicatingKeep?.id || 'fresh'}-${suggestedPageName}`}
            photos={photos}
            editingKeep={editingKeep}
            duplicatingKeep={duplicatingKeep}
            suggestedTitle={suggestedPageName}
            onUpdatePhotos={setPhotos}
            onRetake={() => go(editingKeep || duplicatingKeep ? 'album' : 'camera')}
            onOpenKeeps={openAlbum}
            onOpenSpatial={() => openSpatialFromPhotos(photos)}
          />
        )}

        {screen === 'spatial' && !albumClosed && (
          <SpatialStudio
            photos={spatialPhotos}
            onOpenKeeps={openAlbum}
          />
        )}

        {screen === 'recap' && !albumClosed && (
          <RecapScreen
            onBack={() => go('album')}
            onNeedPages={() => startNewPage(false)}
            initialIds={recapIds}
          />
        )}
      </main>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A2422]/40">
          <div className="w-full max-w-sm card-paper p-5 flex flex-col gap-3">
            <h3 className="font-serif text-xl text-[#2A2422]">Leave this page?</h3>
            <p className="text-sm text-[#6F6560] leading-relaxed">
              Unsaved photos will be cleared. Download anything you want to keep first.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setShowResetConfirm(false)} className="btn-secondary">
                Stay
              </button>
              <button onClick={handleResetSession} className="btn-primary">
                Back to album
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
