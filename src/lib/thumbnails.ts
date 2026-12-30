/* Shared single-WebGL-context thumbnail generator using the real TalktoFit 3D ExercisePlayer.
 * Renders crisp real-3D snapshots for each exercise card sequentially, avoiding the 16-context limit.
 */

import { ExercisePlayer, type Sex } from '@/lib/player';
import { CLIP_META } from '@/data/clipMeta';
import { BASE_PATH } from '@/data/exercises';

type Job = {
  clipId: string;
  sex: Sex;
  theme: 'dark' | 'light';
  resolve: (dataUrl: string | null) => void;
};

const cache = new Map<string, string>();
const queue: Job[] = [];
let worker: ExercisePlayer | null = null;
let offCanvas: HTMLCanvasElement | null = null;
let busy = false;

function getKey(clipId: string, sex: Sex, theme: 'dark' | 'light') {
  return `${clipId}|${sex}|${theme}`;
}

function getWorker(): ExercisePlayer | null {
  if (typeof window === 'undefined') return null;
  if (worker) return worker;
  try {
    offCanvas = document.createElement('canvas');
    offCanvas.width = 480;
    offCanvas.height = 360;
    offCanvas.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:480px;height:360px;pointer-events:none;';
    document.body.appendChild(offCanvas);
    worker = new ExercisePlayer(offCanvas, {
      data: `${BASE_PATH}/data`,
      accent: 0xff4d3d,
      background: 0x0d1017,
    });
    return worker;
  } catch (e) {
    console.warn('3D thumbnail worker unavailable:', e);
    return null;
  }
}

async function processQueue() {
  if (busy) return;
  busy = true;
  while (queue.length > 0) {
    const job = queue.shift()!;
    const key = getKey(job.clipId, job.sex, job.theme);
    if (cache.has(key)) {
      job.resolve(cache.get(key)!);
      continue;
    }
    const p = getWorker();
    if (!p || !offCanvas) {
      job.resolve(null);
      continue;
    }
    try {
      const shares = CLIP_META[job.clipId]?.muscles.map((m) => m.share) ?? [1];
      const bg = job.theme === 'light' ? 0xeeece6 : 0x0d1017;
      const accent = job.theme === 'light' ? 0xdc3f2e : 0xff4d3d;
      p.setColors(accent, bg);
      const ok = await p.load(job.clipId, job.sex, shares);
      if (!ok) {
        job.resolve(null);
        continue;
      }
      // Pause at mid-peak contraction frame so muscle highlight pops clearly!
      p.pause();
      const targetFrame = Math.floor(p.frames * 0.42);
      p.seek(targetFrame);
      // Let one microtask settle WebGL buffer before reading snapshot
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const dataUrl = offCanvas.toDataURL('image/webp', 0.86);
      cache.set(key, dataUrl);
      job.resolve(dataUrl);
    } catch {
      job.resolve(null);
    }
  }
  busy = false;
}

export function requestThumbnail(clipId: string, sex: Sex, theme: 'dark' | 'light'): Promise<string | null> {
  const key = getKey(clipId, sex, theme);
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    queue.push({ clipId, sex, theme, resolve });
    void processQueue();
  });
}

export function peekThumbnail(clipId: string, sex: Sex, theme: 'dark' | 'light'): string | null {
  return cache.get(getKey(clipId, sex, theme)) ?? null;
}
