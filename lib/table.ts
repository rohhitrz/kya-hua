import { Cutter, rms } from "./pieces";
import type { CatchUp } from "./types";

const RATE = 16_000;
const REMEMBER_MS = 60_000; // older talk is forgotten
const NO_AUDIO_MS = 3_000;
const MUTED_CHUNKS = 50; // 5 s of exact zeros: the microphone is switched off

type Piece = { pcm: Blob | null; endedAt: number; text: string; done: Promise<void> };
export type Trouble = "stopped" | "muted" | null;

type Options = {
  elder: string;
  names: string;
  /** 0 to 1, ten times a second. */
  onLevel: (level: number) => void;
  onTrouble: (trouble: Trouble) => void;
};

/** Listens to the table from the moment the family presses start until they press stop. */
export class Table {
  private cutter = new Cutter();
  private pieces: Piece[] = [];
  private off = new AbortController();
  private lastChunkAt = Date.now();
  private zeros = 0;
  private trouble: Trouble = null;
  private watch: ReturnType<typeof setInterval> | undefined;
  private lock: WakeLockSentinel | null = null;

  private constructor(
    private ctx: AudioContext,
    private stream: MediaStream,
    private o: Options,
  ) {}

  /** Must be called from a tap: phones only open the microphone then. */
  static async open(o: Options) {
    if (!navigator.mediaDevices) throw new Error("The microphone needs a secure (https) page.");
    const ctx = new AudioContext({ sampleRate: RATE });
    let stream: MediaStream | undefined;
    try {
      // Browser clean-up is off: it is tuned for one near voice and removes the far seats.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
      });
      await ctx.audioWorklet.addModule("/table-mic.js");
      await ctx.resume();
      const table = new Table(ctx, stream, o);
      table.start();
      return table;
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      void ctx.close();
      throw e;
    }
  }

  private start() {
    const mic = new AudioWorkletNode(this.ctx, "table-mic", { numberOfOutputs: 0 });
    this.ctx.createMediaStreamSource(this.stream).connect(mic);
    mic.port.onmessage = (e: MessageEvent<Int16Array>) => this.hear(e.data);
    this.lastChunkAt = Date.now();
    this.watch = setInterval(() => this.check(), 1000);
    document.addEventListener("visibilitychange", this.wake);
    void this.wake();
  }

  /** Keeps the screen on, and picks listening up again after a call or a locked screen. */
  private wake = async () => {
    if (document.visibilityState !== "visible") return;
    void this.ctx.resume().catch(() => {});
    const lock = await navigator.wakeLock?.request("screen").catch(() => null);
    if (this.off.signal.aborted) void lock?.release();
    else this.lock = lock ?? null;
  };

  private hear(chunk: Int16Array) {
    if (this.off.signal.aborted) return;
    const level = rms(chunk);
    this.lastChunkAt = Date.now();
    this.zeros = level === 0 ? this.zeros + 1 : 0;
    this.o.onLevel(Math.min(1, Math.max(0, Math.log10(Math.max(level, 1) / 60) / 2)));
    this.send(this.cutter.push(chunk));
  }

  private check() {
    this.forget();
    const now: Trouble =
      Date.now() - this.lastChunkAt > NO_AUDIO_MS ? "stopped" : this.zeros >= MUTED_CHUNKS ? "muted" : null;
    if (now === this.trouble) return;
    this.trouble = now;
    if (now) this.o.onLevel(0);
    this.o.onTrouble(now);
  }

  private forget() {
    this.pieces = this.pieces.filter((p) => Date.now() - p.endedAt < REMEMBER_MS);
  }

  private send(pcm: Int16Array<ArrayBuffer> | null) {
    if (!pcm) return;
    const piece: Piece = { pcm: new Blob([pcm]), endedAt: Date.now(), text: "", done: Promise.resolve() };
    // A failure here is quiet: the audio is kept and tried again when she taps.
    piece.done = this.transcribe(piece).catch(() => {});
    this.pieces.push(piece);
  }

  private async transcribe(piece: Piece) {
    if (!piece.pcm) return;
    const form = new FormData();
    form.set("pcm", piece.pcm, "piece.pcm");
    form.set("elder", this.o.elder);
    form.set("names", this.o.names);
    piece.text = (await this.post<{ text: string }>("/api/hear", form)).text;
    piece.pcm = null;
  }

  private async post<T>(url: string, body: BodyInit): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      body,
      signal: AbortSignal.any([this.off.signal, AbortSignal.timeout(20_000)]),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(data?.error ?? `The server answered ${res.status}.`);
    return data;
  }

  /** She tapped. */
  async whatHappened(): Promise<CatchUp> {
    this.send(this.cutter.flush());
    this.forget();
    const pieces = [...this.pieces];
    await Promise.all(pieces.map((p) => p.done));
    // If part of the last minute is still missing, say so rather than answer from half of it.
    await Promise.all(pieces.map((p) => this.transcribe(p)));
    const heard = pieces.map((p) => p.text).filter(Boolean);
    if (!heard.length) return { clear: false, topic: "", quote: "", question: null, dropped: [] };
    return this.post("/api/answer", JSON.stringify({ heard, elder: this.o.elder, names: this.o.names }));
  }

  close() {
    this.off.abort();
    clearInterval(this.watch);
    document.removeEventListener("visibilitychange", this.wake);
    void this.lock?.release();
    this.stream.getTracks().forEach((t) => t.stop());
    void this.ctx.close();
    this.pieces = [];
  }
}
