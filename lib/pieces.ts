export const CHUNK_MS = 100;
const MIN_PIECE = 80; // chunks: 8 s
const MAX_PIECE = 160; // chunks: 16 s

/**
 * A busy table has no silence, so Saaras's own detector never ends a piece and cuts it
 * mid-sentence near 19 s, losing words. We cut first, at a dip between speakers.
 */
export function quietMoment(loudness: number[]) {
  if (loudness.length < MIN_PIECE) return false;
  if (loudness.length >= MAX_PIECE) return true;
  const typical = [...loudness].sort((a, b) => a - b)[loudness.length >> 1];
  const now = (loudness.at(-1)! + loudness.at(-2)!) / 2;
  // Accept a shallower dip the longer we wait.
  const waited = (loudness.length - MIN_PIECE) / (MAX_PIECE - MIN_PIECE);
  return now < typical * (0.3 + 0.4 * waited);
}

export function rms(samples: Int16Array) {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / (samples.length || 1));
}

/** Loudness of the last 90 s: how loud this room is when nobody speaks. */
const ROOM_CHUNKS = 900;
const ALMOST_SILENT = 40; // out of 32767

/** Cuts a live microphone into pieces for Saaras, and drops the ones with no voice in them. */
export class Cutter {
  private chunks: Int16Array[] = [];
  private loudness: number[] = [];
  private room: number[] = [];

  /** Returns a finished piece when it is time to cut, otherwise null. */
  push(chunk: Int16Array): Int16Array<ArrayBuffer> | null {
    const level = rms(chunk);
    this.chunks.push(chunk);
    this.loudness.push(level);
    this.room.push(level);
    if (this.room.length > ROOM_CHUNKS) this.room.shift();
    return quietMoment(this.loudness) ? this.flush() : null;
  }

  /** Whatever has been heard since the last cut: used the moment she taps. */
  flush(): Int16Array<ArrayBuffer> | null {
    const { chunks, loudness } = this;
    this.chunks = [];
    this.loudness = [];
    if (!hasVoice(loudness, this.room)) return null;
    const piece = new Int16Array(chunks.reduce((n, c) => n + c.length, 0));
    let at = 0;
    for (const c of chunks) {
      piece.set(c, at);
      at += c.length;
    }
    return piece;
  }
}

/**
 * Given pure silence, Saaras can write a whole sentence out of the family names we pass it.
 * Voices rise above the room's own steady noise. The bar is low on purpose: sending some
 * fan noise is harmless (Saaras returns nothing), but dropping a quiet voice is not.
 */
export function hasVoice(loudness: number[], room: number[]) {
  const floor = [...room].sort((a, b) => a - b)[Math.floor(room.length * 0.1)] ?? 0;
  const bar = Math.max(ALMOST_SILENT, floor * 1.5);
  return loudness.filter((l) => l > bar).length >= 3;
}
