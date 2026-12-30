/* Instant pre-baked transparent 3D WebP thumbnails (~11 KB each) + full-asset hover prefetch.
 * Shares the global Library cache with Hero and Modal so every exercise opens near-instantly!
 */

import { Library, type Sex } from '@/lib/player';
import { BASE_PATH } from '@/data/exercises';

const sharedLib = new Library(`${BASE_PATH}/data`);
const warmedSkins = new Set<Sex>();

export function getThumbnailUrl(clipId: string, sex: Sex): string {
  return `${BASE_PATH}/thumbs/${clipId}-${sex}.webp`;
}

export function prefetchClip(clipId: string, sex: Sex): void {
  if (typeof window === 'undefined') return;
  if (!warmedSkins.has(sex)) {
    warmedSkins.add(sex);
    const img = new Image();
    img.src = sharedLib.skin(sex);
  }
  void sharedLib.prefetch(clipId, sex);
}
