/* Instant pre-baked transparent 3D WebP thumbnails (~11 KB each) + lightweight hover prefetch.
 * Zero runtime WebGL worker needed — keeps scrolling at a locked 60-120fps on all devices.
 */

import type { Sex } from '@/lib/player';
import { BASE_PATH } from '@/data/exercises';

const prefetched = new Set<string>();

export function getThumbnailUrl(clipId: string, sex: Sex): string {
  return `${BASE_PATH}/thumbs/${clipId}-${sex}.webp`;
}

export function prefetchClip(clipId: string, sex: Sex): void {
  if (typeof window === 'undefined') return;
  const key = `${clipId}-${sex}`;
  if (prefetched.has(key)) return;
  prefetched.add(key);

  const skinKey = `skin-${sex}`;
  if (!prefetched.has(skinKey)) {
    prefetched.add(skinKey);
    const img = new Image();
    img.src = `${BASE_PATH}/data/skins/${sex}.jpg`;
  }

  // Warm browser HTTP cache quietly without blocking the main thread
  fetch(`${BASE_PATH}/data/clips/${key}.bin`, { priority: 'low' } as RequestInit).catch(() => {});
}
