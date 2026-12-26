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

/** People pause right after "दादी,", so cuts land there. Each piece starts 2 s early to keep her name. */
const LEAD_IN = 20; // chunks
const JUDGE_BY = 100; // chunks: the last 10 s show how loud the background is
const ALMOST_SILENT = 40; // out of 32767
const ABOVE_NOISE = 1.65;

/** Cuts a live microphone into pieces for Saaras, and drops the ones it could not hear properly. */
export class Cutter {
  private chunks: Int16Array[] = [];
  private loudness: number[] = [];
  private recent: number[] = [];
  private leadIn: Int16Array[] = [];

  private lead: number;

  constructor(lead = LEAD_IN) {
    this.lead = lead;
  }

  /** Returns a finished piece when it is time to cut, otherwise null. */
  push(chunk: Int16Array): Int16Array<ArrayBuffer> | null {
    const level = rms(chunk);
    this.chunks.push(chunk);
    this.loudness.push(level);
    this.recent.push(level);
    if (this.recent.length > MAX_PIECE) this.recent.shift();
    return quietMoment(this.loudness) ? this.flush() : null;
  }

  /** Ends the piece here. "gap": listening pauses, so the next piece has nothing to do with this one. */
  flush(gap = false): Int16Array<ArrayBuffer> | null {
    const piece = this.peek();
    this.leadIn = gap || !this.lead ? [] : [...this.leadIn, ...this.chunks].slice(-this.lead);
    this.chunks = [];
    this.loudness = [];
    return piece;
  }

  /**
   * A copy of what has been heard since the last cut, used the moment she taps. The piece itself goes on,
   * so a tap in the middle of a sentence does not split it, and a word too short to judge yet is not lost.
   */
  peek(): Int16Array<ArrayBuffer> | null {
    if (!canHear(this.loudness, this.recent)) return null;
    const chunks = [...this.leadIn, ...this.chunks];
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
 * Does a voice stand out from the background? If not, the piece must not reach Saaras:
 * in heavy noise, and in pure silence, it can write a sensible sentence nobody said.
 * The cut-off comes from scenes mixed with steady noise. Where voice and noise were equally
 * loud the words were still mostly right; with noise 4 dB louder they were often wrong.
 */
export function canHear(piece: number[], recent: number[], loudChunks = 5) {
  const background = [...recent.slice(-Math.max(JUDGE_BY, piece.length))].sort((a, b) => a - b);
  const floor = background[Math.floor(background.length * 0.1)] ?? 0;
  const voice = [...piece].sort((a, b) => b - a)[loudChunks - 1] ?? 0; // reached for half a second
  return voice > Math.max(ALMOST_SILENT, floor * ABOVE_NOISE);
}
