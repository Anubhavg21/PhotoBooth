import { CapturedPhoto, LayoutId } from '../types';
import { printedDate } from './memoryTitle';

export interface Keep {
  id: string;
  createdAt: number;
  memoryTitle: string;
  lookName: string;
  imageDataUrl: string;
  mood?: string;
  displayDate?: string;
  photos?: CapturedPhoto[];
  lookId?: string;
  layoutId?: LayoutId;
  showDateStamp?: boolean;
  note?: string;
  pinned?: boolean;
  backNote?: string;
  voiceDataUrl?: string;
  voiceMime?: string;
  pairId?: string;
  dontBringBack?: boolean;
  putAside?: boolean;
}

export interface SaveKeepResult {
  keep: Keep;
  droppedOldest: boolean;
}

const DB_NAME = 'click-and-keep';
const DB_VERSION = 2;
const STORE = 'keeps';
export const MAX_KEEPS = 48;
export const BACK_NOTE_MAX = 800;
export const VOICE_NOTE_MAX_MS = 8000;
export const YEAR_BOOK_MIN_PAGES = 6;

export class AlbumFullError extends Error {
  constructor() {
    super(`This album holds ${MAX_KEEPS} pages. Save a copy, then remove a page before keeping another.`);
    this.name = 'AlbumFullError';
  }
}

function displayDateFrom(timestamp: number): string {
  return printedDate(new Date(timestamp));
}

function clipBackNote(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const clean = value.trim().slice(0, BACK_NOTE_MAX);
  return clean || undefined;
}

function normalizeKeep(keep: Keep): Keep {
  const voiceDataUrl =
    typeof keep.voiceDataUrl === 'string' && keep.voiceDataUrl.startsWith('data:audio')
      ? keep.voiceDataUrl
      : undefined;
  return {
    ...keep,
    displayDate: displayDateFrom(keep.createdAt),
    photos: keep.photos?.map((photo) => ({
      ...photo,
      motionFrames: undefined,
    })),
    backNote: clipBackNote(keep.backNote),
    voiceDataUrl,
    voiceMime: voiceDataUrl ? keep.voiceMime : undefined,
    pairId: typeof keep.pairId === 'string' && keep.pairId ? keep.pairId : undefined,
    dontBringBack: keep.dontBringBack === true ? true : undefined,
    putAside: keep.putAside === true ? true : undefined,
  };
}

export function isPutAside(keep: Keep): boolean {
  return keep.putAside === true;
}

export function livingKeeps(keeps: Keep[]): Keep[] {
  return keeps.filter((keep) => !isPutAside(keep));
}

export function asideKeeps(keeps: Keep[]): Keep[] {
  return keeps.filter((keep) => isPutAside(keep));
}

export function canReturnToDay(keep: Keep): boolean {
  return !isPutAside(keep) && keep.dontBringBack !== true;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readAll(db: IDBDatabase): Promise<Keep[]> {
  return ((await requestToPromise(
    db.transaction(STORE, 'readonly').objectStore(STORE).getAll()
  )) as Keep[]).map(normalizeKeep);
}

async function writePuts(db: IDBDatabase, puts: Keep[], deletes: string[] = []): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    deletes.forEach((id) => store.delete(id));
    puts.forEach((keep) => store.put(normalizeKeep(keep)));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function listKeeps(): Promise<Keep[]> {
  const db = await openDb();
  try {
    const keeps = await readAll(db);
    return keeps.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  } finally {
    db.close();
  }
}

export async function countKeeps(): Promise<number> {
  const keeps = await listKeeps();
  return keeps.length;
}

export async function saveKeep(input: {
  memoryTitle: string;
  lookName: string;
  imageDataUrl: string;
  mood?: string;
  createdAt?: number;
  photos?: CapturedPhoto[];
  lookId?: string;
  layoutId?: LayoutId;
  showDateStamp?: boolean;
  note?: string;
  pinned?: boolean;
  id?: string;
  backNote?: string;
  voiceDataUrl?: string;
  voiceMime?: string;
  pairId?: string;
  dontBringBack?: boolean;
  putAside?: boolean;
}): Promise<SaveKeepResult> {
  const db = await openDb();
  try {
    const existing = await readAll(db);
    const updating = Boolean(input.id && existing.some((keep) => keep.id === input.id));
    if (!updating && existing.length >= MAX_KEEPS) {
      throw new AlbumFullError();
    }
    const previous = existing.find((keep) => keep.id === input.id);
    const createdAt = input.createdAt ?? previous?.createdAt ?? Date.now();

    const keep: Keep = normalizeKeep({
      id: input.id || `keep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt,
      memoryTitle: input.memoryTitle.trim() || 'Untitled page',
      lookName: input.lookName.trim() || 'Album page',
      imageDataUrl: input.imageDataUrl,
      mood: input.mood,
      displayDate: displayDateFrom(createdAt),
      photos: input.photos,
      lookId: input.lookId,
      layoutId: input.layoutId,
      showDateStamp: input.showDateStamp,
      note: input.note ?? previous?.note,
      pinned: input.pinned ?? previous?.pinned,
      backNote: input.backNote ?? previous?.backNote,
      voiceDataUrl: input.voiceDataUrl ?? previous?.voiceDataUrl,
      voiceMime: input.voiceMime ?? previous?.voiceMime,
      pairId: input.pairId ?? previous?.pairId,
      dontBringBack: input.dontBringBack ?? previous?.dontBringBack,
      putAside: input.putAside ?? previous?.putAside,
    });

    await writePuts(db, [keep]);
    return { keep, droppedOldest: false };
  } finally {
    db.close();
  }
}

export async function deleteKeep(id: string): Promise<Keep | null> {
  const db = await openDb();
  try {
    const existing = await readAll(db);
    const current = existing.find((keep) => keep.id === id);
    if (!current) return null;
    const partner = current.pairId
      ? existing.find((keep) => keep.id !== id && keep.pairId === current.pairId)
      : undefined;
    const puts = partner ? [{ ...partner, pairId: undefined }] : [];
    await writePuts(db, puts, [id]);
    return partner || null;
  } finally {
    db.close();
  }
}

export async function putKeep(keep: Keep): Promise<void> {
  const db = await openDb();
  try {
    await writePuts(db, [keep]);
  } finally {
    db.close();
  }
}

export async function updateKeep(
  id: string,
  patch: Partial<
    Pick<
      Keep,
      | 'memoryTitle'
      | 'mood'
      | 'note'
      | 'imageDataUrl'
      | 'pinned'
      | 'backNote'
      | 'voiceDataUrl'
      | 'voiceMime'
      | 'pairId'
      | 'photos'
      | 'lookName'
      | 'lookId'
      | 'layoutId'
      | 'showDateStamp'
      | 'dontBringBack'
      | 'putAside'
    >
  >
): Promise<Keep | null> {
  const db = await openDb();
  try {
    const current = (await requestToPromise(
      db.transaction(STORE, 'readonly').objectStore(STORE).get(id)
    )) as Keep | undefined;
    if (!current) return null;

    const next: Keep = normalizeKeep({
      ...current,
      memoryTitle: patch.memoryTitle?.trim() || current.memoryTitle,
      mood: patch.mood ?? current.mood,
      note: patch.note !== undefined ? patch.note : current.note,
      imageDataUrl: patch.imageDataUrl || current.imageDataUrl,
      pinned: patch.pinned ?? current.pinned,
      backNote: patch.backNote !== undefined ? patch.backNote : current.backNote,
      voiceDataUrl: patch.voiceDataUrl !== undefined ? patch.voiceDataUrl : current.voiceDataUrl,
      voiceMime: patch.voiceMime !== undefined ? patch.voiceMime : current.voiceMime,
      pairId: patch.pairId !== undefined ? patch.pairId : current.pairId,
      photos: patch.photos !== undefined ? patch.photos : current.photos,
      lookName: patch.lookName ?? current.lookName,
      lookId: patch.lookId ?? current.lookId,
      layoutId: patch.layoutId ?? current.layoutId,
      showDateStamp: patch.showDateStamp ?? current.showDateStamp,
      dontBringBack: patch.dontBringBack !== undefined ? patch.dontBringBack : current.dontBringBack,
      putAside: patch.putAside !== undefined ? patch.putAside : current.putAside,
    });

    await writePuts(db, [next]);
    return next;
  } finally {
    db.close();
  }
}

export async function pinKeep(id: string): Promise<Keep | null> {
  const keeps = await listKeeps();
  const target = keeps.find((keep) => keep.id === id);
  if (!target) return null;
  const shouldPin = !target.pinned;
  for (const keep of keeps) {
    const pinned = shouldPin && keep.id === id;
    if (Boolean(keep.pinned) !== pinned) {
      await putKeep({ ...keep, pinned });
    }
  }
  return { ...target, pinned: shouldPin };
}

export function featuredKeep(keeps: Keep[]): Keep | null {
  if (keeps.length === 0) return null;
  return keeps.find((keep) => keep.pinned) || [...keeps].sort((a, b) => b.createdAt - a.createdAt)[0];
}

export function bookOrder(keeps: Keep[]): Keep[] {
  return [...keeps].sort((a, b) => a.createdAt - b.createdAt);
}

export function yearOf(timestamp: number): number {
  return new Date(timestamp).getFullYear();
}

export function keepsInYear(keeps: Keep[], year: number): Keep[] {
  return keeps.filter((keep) => yearOf(keep.createdAt) === year).sort((a, b) => a.createdAt - b.createdAt);
}

export function yearsReadyToBind(keeps: Keep[]): number[] {
  const counts = new Map<number, number>();
  keeps.forEach((keep) => {
    const year = yearOf(keep.createdAt);
    counts.set(year, (counts.get(year) || 0) + 1);
  });
  return Array.from(counts.entries())
    .filter(([, count]) => count >= YEAR_BOOK_MIN_PAGES)
    .map(([year]) => year)
    .sort((a, b) => b - a);
}

export function partnerOf(keeps: Keep[], keep: Keep): Keep | null {
  if (!keep.pairId) return null;
  return keeps.find((item) => item.id !== keep.id && item.pairId === keep.pairId) || null;
}

export async function pairKeeps(firstId: string, secondId: string): Promise<{ first: Keep; second: Keep } | null> {
  if (firstId === secondId) return null;
  const keeps = await listKeeps();
  const first = keeps.find((keep) => keep.id === firstId);
  const second = keeps.find((keep) => keep.id === secondId);
  if (!first || !second) return null;
  if (first.pairId && first.pairId !== second.pairId) {
    throw new Error('This page is already paired with another memory.');
  }
  if (second.pairId && second.pairId !== first.pairId) {
    throw new Error('That page is already paired with another memory.');
  }
  const pairId = first.pairId || second.pairId || `pair_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nextFirst = { ...first, pairId };
  const nextSecond = { ...second, pairId };
  await putKeep(nextFirst);
  await putKeep(nextSecond);
  return { first: nextFirst, second: nextSecond };
}

export async function unpairKeep(id: string): Promise<void> {
  const keeps = await listKeeps();
  const target = keeps.find((keep) => keep.id === id);
  if (!target?.pairId) return;
  const pairId = target.pairId;
  for (const keep of keeps) {
    if (keep.pairId === pairId) {
      await putKeep({ ...keep, pairId: undefined });
    }
  }
}

export async function restoreKeep(keep: Keep, partner?: Keep | null): Promise<void> {
  const current = await listKeeps();
  if (!current.some((item) => item.id === keep.id) && current.length >= MAX_KEEPS) {
    throw new AlbumFullError();
  }
  await putKeep(keep);
  if (partner && keep.pairId && current.some((item) => item.id === partner.id && !item.pairId)) {
    await putKeep({ ...partner, pairId: keep.pairId });
  }
}

export interface AlbumBackup {
  app: 'kept' | 'click-and-keep';
  version: 1;
  exportedAt: number;
  keeps: Keep[];
}

export interface PagePass {
  app: 'kept' | 'click-and-keep';
  kind: 'page';
  version: 1;
  keep: Keep;
}

export function buildAlbumBackup(keeps: Keep[]): AlbumBackup {
  return {
    app: 'kept',
    version: 1,
    exportedAt: Date.now(),
    keeps,
  };
}

export function buildPagePass(keep: Keep): PagePass {
  return {
    app: 'kept',
    kind: 'page',
    version: 1,
    keep: normalizeKeep(keep),
  };
}

function isKeep(value: unknown): value is Keep {
  if (!value || typeof value !== 'object') return false;
  const keep = value as Keep;
  return (
    typeof keep.id === 'string' &&
    typeof keep.createdAt === 'number' &&
    typeof keep.memoryTitle === 'string' &&
    typeof keep.lookName === 'string' &&
    typeof keep.imageDataUrl === 'string' &&
    keep.imageDataUrl.startsWith('data:image')
  );
}

function isKnownApp(app: unknown): boolean {
  return app === 'kept' || app === 'click-and-keep';
}

export function parseKeptFile(raw: string): { kind: 'page' | 'album'; keeps: Keep[] } {
  const parsed = JSON.parse(raw) as Partial<AlbumBackup> | Partial<PagePass> | Keep[];
  if (!Array.isArray(parsed) && parsed && 'kind' in parsed && parsed.kind === 'page') {
    if (parsed.app && !isKnownApp(parsed.app)) {
      throw new Error('That file does not look like a Kept page.');
    }
    if (!isKeep(parsed.keep)) {
      throw new Error('That page file has nothing we can open.');
    }
    return { kind: 'page', keeps: [normalizeKeep(parsed.keep)] };
  }

  const keeps = Array.isArray(parsed) ? parsed : 'keeps' in parsed ? parsed.keeps : undefined;
  if (!Array.isArray(keeps) || keeps.length === 0) {
    throw new Error('That file does not look like a Kept album.');
  }
  if (!Array.isArray(parsed) && parsed.app && !isKnownApp(parsed.app)) {
    throw new Error('That file does not look like a Kept album.');
  }
  const valid = keeps.filter(isKeep).map(normalizeKeep);
  if (valid.length === 0) {
    throw new Error('That album copy has no pages we can restore.');
  }
  return { kind: 'album', keeps: valid };
}

export function parseAlbumBackup(raw: string): Keep[] {
  return parseKeptFile(raw).keeps;
}

export async function importKeeps(
  incoming: Keep[]
): Promise<{ added: number; skipped: number; full: boolean }> {
  const existing = await listKeeps();
  const existingIds = new Set(existing.map((keep) => keep.id));
  const fresh = incoming.filter((keep) => !existingIds.has(keep.id));
  const skippedExisting = incoming.length - fresh.length;
  const room = Math.max(0, MAX_KEEPS - existing.length);
  const accepted = fresh.slice(0, room);
  const skippedFull = fresh.length - accepted.length;

  for (const keep of accepted) {
    await putKeep(keep);
  }

  return { added: accepted.length, skipped: skippedExisting + skippedFull, full: skippedFull > 0 };
}

export function keepsFromThisWeek(keeps: Keep[], now = new Date()): Keep[] {
  const start = new Date(now);
  const day = start.getDay();
  const diff = day === 0 ? 6 : day - 1;
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - diff);
  return keeps.filter((keep) => keep.createdAt >= start.getTime());
}

export function keepsFromLastSevenDays(keeps: Keep[], now = new Date()): Keep[] {
  const start = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  return keeps
    .filter((keep) => keep.createdAt >= start)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function findOnThisDayPages(keeps: Keep[], now = new Date()): Keep[] {
  const month = now.getMonth();
  const day = now.getDate();
  const year = now.getFullYear();
  return keeps
    .filter((keep) => {
      if (!canReturnToDay(keep)) return false;
      const date = new Date(keep.createdAt);
      return date.getMonth() === month && date.getDate() === day && date.getFullYear() < year;
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function findOnThisDay(keeps: Keep[], now = new Date()): Keep | null {
  return findOnThisDayPages(keeps, now)[0] || null;
}

export function findOpenAgain(keeps: Keep[], now = new Date()): { keep: Keep; label: string } | null {
  const onThisDay = findOnThisDay(keeps, now);
  if (onThisDay) return { keep: onThisDay, label: 'On this day' };

  const month = now.getMonth();
  const day = now.getDate();
  const year = now.getFullYear();
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const startOfToday = new Date(year, month, day).getTime();
  const lastWeek = keeps.find(
    (keep) => canReturnToDay(keep) && keep.createdAt >= weekAgo && keep.createdAt < startOfToday
  );
  if (lastWeek) return { keep: lastWeek, label: 'Last week' };

  return null;
}

export function keptPageToday(keeps: Keep[], now = new Date()): boolean {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const end = start + 24 * 60 * 60 * 1000;
  return keeps.some((keep) => keep.createdAt >= start && keep.createdAt < end);
}
