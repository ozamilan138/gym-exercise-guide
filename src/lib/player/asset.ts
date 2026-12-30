/** Reads the files described in docs/FORMAT.md.
 * Uses module-level shared caches so Hero, Modal, and hover prefetch
 * NEVER download the same clip, rig, or equipment file twice!
 */

export type Sex = 'male' | 'female'
export type Vec3 = [number, number, number]

export interface Framing {
  center: Vec3
  from: Vec3
  height: number
  width: number
  radius?: number
}

export interface Header {
  layout: Record<string, [offset: number, bytes: number]>
  counts: number[]
  colors: number[]
}

export interface ClipHeader extends Header {
  rig: string
  rigHash: string
  fps: number
  steps: number[][]
  paths: Record<string, string>
  offsets?: string[]
  timings?: Record<string, string>
  overheadSwitch?: string
  prop?: string
  propJoints?: string[]
  stationary?: string
  pieces?: [string, number, number, number, number, number, number, number][]
  rigid?: string[]
  parts?: number[][]
  water?: number
  shadows?: [number, number, number, number][]
  bounds?: [Vec3, Vec3]
  camera: Framing
  guides?: Record<string, Framing>
}

export interface RigHeader extends Header {
  joints: string[]
}

type Numbers = Float32Array | Uint16Array | Uint8Array
type Maker<T extends Numbers> = {
  new (buffer: ArrayBuffer, offset: number, length: number): T
  BYTES_PER_ELEMENT: number
}

export class Asset<H extends Header = Header> {
  constructor(
    readonly header: H,
    private readonly bytes: ArrayBuffer,
    private readonly start = 0,
  ) {}

  has(key: string) {
    return key in this.header.layout
  }

  array<T extends Numbers>(key: string, Type: Maker<T>): T {
    const span = this.header.layout[key]
    if (!span) throw new Error(`Missing section "${key}"`)
    const [offset, size] = span
    const from = this.start + offset
    if (offset < 0 || from + size > this.bytes.byteLength || size % Type.BYTES_PER_ELEMENT) {
      throw new Error(`Damaged section "${key}"`)
    }
    return new Type(this.bytes, from, size / Type.BYTES_PER_ELEMENT)
  }

  floats(key: string) {
    return this.array(key, Float32Array)
  }
}

export function readClip(bytes: ArrayBuffer): Asset<ClipHeader> {
  const view = new DataView(bytes)
  if (bytes.byteLength < 16 || view.getUint32(0) !== 0x54544631) throw new Error('Not a TTF1 clip')
  const start = view.getUint32(4, true)
  if (start < 16 || start % 16 || start >= bytes.byteLength) throw new Error('Damaged TTF1 clip')
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, start - 8))) as ClipHeader
  return new Asset(header, bytes, start)
}

async function get(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  return response
}

// Global module-level caches shared across ALL ExercisePlayer instances & hover prefetch!
const GLOBAL_PAIRS = new Map<string, Promise<Asset>>()
const GLOBAL_CLIPS = new Map<string, Promise<Asset<ClipHeader>>>()

/** Fetches clips, rigs, and equipment with global in-memory deduplication & caching. */
export class Library {
  constructor(readonly base: string) {}

  clip(id: string, sex: Sex, _signal?: AbortSignal): Promise<Asset<ClipHeader>> {
    const key = `${this.base}/clips/${id}-${sex}.bin`
    let cached = GLOBAL_CLIPS.get(key)
    if (!cached) {
      cached = get(key)
        .then((r) => r.arrayBuffer())
        .then((buf) => readClip(buf))
      cached.catch(() => GLOBAL_CLIPS.delete(key))
      GLOBAL_CLIPS.set(key, cached)
    }
    return cached
  }

  /** Preload a clip + its rig + all equipment into memory quietly on hover/touch. */
  async prefetch(id: string, sex: Sex) {
    try {
      const clip = await this.clip(id, sex)
      const { rig, prop, stationary, pieces = [], rigid = [] } = clip.header
      const jobs: Promise<unknown>[] = [this.rig(rig)]
      if (prop) jobs.push(this.equipment(prop))
      if (stationary) jobs.push(this.equipment(stationary))
      for (const [name] of pieces) jobs.push(this.equipment(name))
      for (const name of rigid) jobs.push(this.equipment(name))
      await Promise.allSettled(jobs)
    } catch {
      // Quiet prefetch failure is safe; modal retries cleanly on click
    }
  }

  rig(name: string) {
    return this.pair('rigs', name) as Promise<Asset<RigHeader>>
  }

  equipment(name: string) {
    return this.pair('equipment', name)
  }

  skin(sex: Sex) {
    return `${this.base}/skins/${sex}.jpg`
  }

  private pair(folder: string, name: string) {
    const path = `${this.base}/${folder}/${name}`
    let asset = GLOBAL_PAIRS.get(path)
    if (!asset) {
      asset = Promise.all([
        get(`${path}.json`).then((r) => r.json() as Promise<Header>),
        get(`${path}.bin`).then((r) => r.arrayBuffer()),
      ]).then(([header, bytes]) => new Asset(header, bytes))
      asset.catch(() => GLOBAL_PAIRS.delete(path))
      GLOBAL_PAIRS.set(path, asset)
    }
    return asset
  }
}
