const PIN_KEY = 'kept_album_pin_v1';
const UNLOCK_KEY = 'kept_album_unlocked_v1';

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`kept:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function hasAlbumPin(): boolean {
  try {
    return Boolean(localStorage.getItem(PIN_KEY));
  } catch {
    return false;
  }
}

export function isAlbumUnlocked(): boolean {
  try {
    if (!hasAlbumPin()) return true;
    return sessionStorage.getItem(UNLOCK_KEY) === '1';
  } catch {
    return true;
  }
}

export function lockAlbum(): void {
  try {
    sessionStorage.removeItem(UNLOCK_KEY);
  } catch {
    // Ignore storage issues.
  }
}

export async function setAlbumPin(pin: string): Promise<void> {
  const clean = pin.trim();
  if (!/^\d{4,8}$/.test(clean)) {
    throw new Error('Use a PIN of 4 to 8 numbers.');
  }
  localStorage.setItem(PIN_KEY, await hashPin(clean));
  sessionStorage.setItem(UNLOCK_KEY, '1');
}

export async function clearAlbumPin(pin: string): Promise<void> {
  if (!(await unlockAlbum(pin))) {
    throw new Error('That PIN does not match.');
  }
  localStorage.removeItem(PIN_KEY);
  sessionStorage.removeItem(UNLOCK_KEY);
}

export async function unlockAlbum(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PIN_KEY);
  if (!stored) {
    sessionStorage.setItem(UNLOCK_KEY, '1');
    return true;
  }
  const matches = stored === (await hashPin(pin.trim()));
  if (matches) sessionStorage.setItem(UNLOCK_KEY, '1');
  return matches;
}
