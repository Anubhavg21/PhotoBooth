import { buildAlbumBackup, listKeeps } from './keeps';
import { triggerBlobDownload } from './downloadHelper';

export async function downloadAlbumCopy(): Promise<'saved' | 'empty'> {
  const current = await listKeeps();
  if (current.length === 0) return 'empty';
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(buildAlbumBackup(current))], { type: 'application/json' });
  triggerBlobDownload(blob, `kept-album-${stamp}.json`);
  return 'saved';
}
