export interface Keep {
  id: string;
  createdAt: number;
  memoryTitle: string;
  lookName: string;
  imageDataUrl: string;
  mood?: string;
}

export interface SaveKeepResult {
  keep: Keep;
  droppedOldest: boolean;
}

const DB_NAME = 'click-and-keep';
const DB_VERSION = 1;
const STORE = 'keeps';
export const MAX_KEEPS = 24;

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

export async function listKeeps(): Promise<Keep[]> {
  const db = await openDb();
  try {
    const keeps = await requestToPromise(
      db.transaction(STORE, 'readonly').objectStore(STORE).getAll()
    );
    return (keeps as Keep[]).sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

export async function saveKeep(input: {
  memoryTitle: string;
  lookName: string;
  imageDataUrl: string;
  mood?: string;
}): Promise<SaveKeepResult> {
  const db = await openDb();
  try {
    const existing = (await requestToPromise(
      db.transaction(STORE, 'readonly').objectStore(STORE).getAll()
    )) as Keep[];

    const sorted = [...existing].sort((a, b) => a.createdAt - b.createdAt);
    const overflow = existing.length >= MAX_KEEPS ? sorted.slice(0, existing.length - MAX_KEEPS + 1) : [];

    const keep: Keep = {
      id: `keep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      memoryTitle: input.memoryTitle.trim() || 'untitled memory',
      lookName: input.lookName.trim() || 'Your strip',
      imageDataUrl: input.imageDataUrl,
      mood: input.mood,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      overflow.forEach((old) => store.delete(old.id));
      store.add(keep);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });

    return { keep, droppedOldest: overflow.length > 0 };
  } finally {
    db.close();
  }
}

export async function deleteKeep(id: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
