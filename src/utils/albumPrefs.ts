const NAME_KEY = 'kept_album_name_v1';

export function getAlbumName(): string {
  try {
    return localStorage.getItem(NAME_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function setAlbumName(name: string): void {
  const clean = name.trim().slice(0, 40);
  try {
    if (clean) localStorage.setItem(NAME_KEY, clean);
    else localStorage.removeItem(NAME_KEY);
  } catch {
    // Ignore storage issues.
  }
}
