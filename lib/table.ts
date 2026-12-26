import { canHear, Cutter, rms } from "./pieces";
import type { CatchUp } from "./types";

const RATE = 16_000;
const REMEMBER_MS = 60_000; // older talk is forgotten
const NO_AUDIO_MS = 3_000;
const ROOM_CHUNKS = 100;
const ECHO_MS = 300; // the room keeps ringing after the phone stops speaking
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
  private room: number[] = []; // loudness of the last 10 s
  private reply: Int16Array<ArrayBuffer>[] | null = null; // set while she is speaking her reply
  private speaking = false;
  private voices = new Map<string, Promise<AudioBuffer>>();
  private trouble: Trouble = null;
  private watch: ReturnType<typeof setInterval> | undefined;
  private lock: WakeLockSentinel | null = null;

  private constructor(
    private ctx: AudioContext,
    private speaker: AudioContext,
    private stream: MediaStream,
    private o: Options,
  ) {}

  /** Must be called from a tap: phones only open the microphone then. */
  static async open(o: Options) {
    if (!navigator.mediaDevices) throw new Error("The microphone needs a secure (https) page.");
    const ctx = new AudioContext({ sampleRate: RATE });
    const speaker = new AudioContext(); // opened now, because phones allow sound only from a tap
    let stream: MediaStream | undefined;
    try {
      // Browser clean-up is off: it is tuned for one near voice and removes the far seats.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
      });
      await ctx.audioWorklet.addModule("/table-mic.js");
      await Promise.all([ctx.resume(), speaker.resume()]);
      const table = new Table(ctx, speaker, stream, o);
      table.start();
      return table;
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      void ctx.close();
      void speaker.close();
      throw e;
    }
  }

  private start() {
    const mic = new AudioWorkletNode(this.ctx, "table-mic", { numberOfOutputs: 0 });
    this.ctx.createMediaStreamSource(this.stream).connect(mic);
    mic.port.onmessage = (e: MessageEvent<Int16Array<ArrayBuffer>>) => this.hear(e.data);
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

  private hear(chunk: Int16Array<ArrayBuffer>) {
    if (this.off.signal.aborted) return;
    const level = rms(chunk);
    this.lastChunkAt = Date.now();
    this.zeros = level === 0 ? this.zeros + 1 : 0;
    this.o.onLevel(Math.min(1, Math.max(0, Math.log10(Math.max(level, 1) / 60) / 2)));
    if (this.speaking) return; // the phone's own voice is not table talk
    this.room.push(level);
    if (this.room.length > ROOM_CHUNKS) this.room.shift();
    if (this.reply) this.reply.push(chunk);
    else this.send(this.cutter.push(chunk));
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
    piece.text = await this.words(piece.pcm);
    piece.pcm = null;
  }

  private async words(pcm: Blob) {
    const form = new FormData();
    form.set("pcm", pcm, "piece.pcm");
    form.set("elder", this.o.elder);
    form.set("names", this.o.names);
    const { text } = await (await this.post("/api/hear", form)).json();
    return String(text ?? "");
  }

  private async post(url: string, body: BodyInit) {
    const res = await fetch(url, {
      method: "POST",
      body,
      signal: AbortSignal.any([this.off.signal, AbortSignal.timeout(20_000)]),
    });
    if (res.ok) return res;
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? `The server answered ${res.status}.`);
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
    const asked = JSON.stringify({ heard, elder: this.o.elder, names: this.o.names });
    return (await this.post("/api/answer", asked)).json();
  }

  /** From here until endReply, the microphone belongs to her and not to the table. */
  startReply() {
    this.send(this.cutter.flush(true));
    this.reply = [];
  }

  /** What she said, or "" if it could not be heard. */
  async endReply() {
    const chunks = this.reply ?? [];
    this.reply = null;
    if (!canHear(chunks.map(rms), this.room, 3)) return "";
    return this.words(new Blob(chunks));
  }

  cancelReply() {
    this.reply = null;
  }

  private voice(text: string) {
    let voice = this.voices.get(text);
    if (!voice) {
      voice = this.post("/api/speak", JSON.stringify({ text, elder: this.o.elder }))
        .then((res) => res.arrayBuffer())
        .then((wav) => this.speaker.decodeAudioData(wav));
      this.voices.set(text, voice);
      voice.catch(() => this.voices.delete(text)); // so the next tap tries again
    }
    return voice;
  }

  /** Fetches the short replies early, so they play the moment she taps. */
  prepare(texts: string[]) {
    for (const text of texts) void this.voice(text);
  }

  /** Says it aloud. Finishes when the phone has stopped speaking. */
  async say(text: string) {
    const audio = await this.voice(text);
    await this.speaker.resume();
    this.send(this.cutter.flush(true));
    this.speaking = true;
    try {
      const source = this.speaker.createBufferSource();
      source.buffer = audio;
      source.connect(this.speaker.destination);
      await new Promise<void>((done) => {
        source.onended = () => done();
        this.off.signal.addEventListener("abort", () => done(), { once: true });
        source.start();
      });
      await new Promise((done) => setTimeout(done, ECHO_MS));
    } finally {
      this.speaking = false;
    }
  }

  close() {
    this.off.abort();
    clearInterval(this.watch);
    document.removeEventListener("visibilitychange", this.wake);
    void this.lock?.release();
    this.stream.getTracks().forEach((t) => t.stop());
    void this.ctx.close();
    void this.speaker.close();
    this.pieces = [];
    this.reply = null;
  }
}
