import type { Lang } from "./languages";
import { canHear, Cutter, rms } from "./pieces";
import type { CatchUp } from "./types";

const RATE = 16_000;
const REMEMBER_MS = 60_000; // older talk is forgotten
const NO_AUDIO_MS = 3_000;
const ROOM_CHUNKS = 100;
const ECHO_MS = 300; // the room keeps ringing after the phone stops speaking
const MUTED_CHUNKS = 50; // 5 s of exact zeros: the microphone is switched off

const ANSWER_MS = 28_000; // the server may need 23 s: 15 for Sarvam 105B or Bulbul, and 8 to translate
const RESUME_MS = 3_000;
const LATE_MS = 2_000; // how far past its length a reply may run before we call it interrupted

/** Times are clock times. "trying": the request now under way for it, so taps share one instead of adding more. */
type Piece = { pcm: Blob | null; startedAt: number; endedAt: number; text: string; trying: Promise<void> | null };
export type Trouble = "stopped" | "muted" | null;

type Options = {
  elder: string;
  names: string;
  /** The language at the table, and the one she reads and answers in. */
  speaks: Lang;
  reads: Lang;
  /** 0 to 1, ten times a second. */
  onLevel: (level: number) => void;
  onTrouble: (trouble: Trouble) => void;
};

const inTime = <T>(work: Promise<T>, ms: number) => {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, fail) => {
    timer = setTimeout(() => fail(new Error("The phone could not finish speaking.")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
};

/** AbortSignal.any does this, but iPhones before iOS 17.4 do not have it. */
export function stopsWith(off: AbortSignal, ms: number) {
  const both = new AbortController();
  const stop = () => {
    clearTimeout(timer);
    both.abort(off.reason);
  };
  const timer = setTimeout(() => {
    off.removeEventListener("abort", stop);
    both.abort(new DOMException("The server took too long. Try again.", "TimeoutError"));
  }, ms);
  if (off.aborted) stop();
  else off.addEventListener("abort", stop, { once: true });
  return both.signal;
}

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
  private shown: { heard: string; said: number | null } | null = null; // the question on her screen
  private answered: { heard: string; said: number | null; at: number } | null = null; // the last one she replied to, and when
  private voices = new Map<string, Promise<AudioBuffer>>();
  private trouble: Trouble = null;
  private watch: ReturnType<typeof setInterval> | undefined;
  private lock: WakeLockSentinel | null = null;

  private constructor(
    private ctx: AudioContext,
    private speaker: AudioContext,
    private stream: MediaStream,
    private source: MediaStreamAudioSourceNode,
    private o: Options,
  ) {}

  /** Must be called from a tap: phones only open the microphone then. */
  static async open(o: Options) {
    if (!navigator.mediaDevices) throw new Error("The microphone needs a secure (https) page.");
    let ctx = new AudioContext({ sampleRate: RATE });
    const speaker = new AudioContext(); // opened now, because phones allow sound only from a tap
    let stream: MediaStream | undefined;
    try {
      // Browser clean-up is off: it is tuned for one near voice and removes the far seats.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
      });
      let source: MediaStreamAudioSourceNode;
      try {
        source = ctx.createMediaStreamSource(stream);
      } catch {
        // Firefox refuses a context at another rate than the microphone's (Mozilla bug 1674892). table-mic.js then resamples.
        void ctx.close();
        ctx = new AudioContext();
        source = ctx.createMediaStreamSource(stream);
      }
      await ctx.audioWorklet.addModule("/table-mic.js");
      await Promise.all([ctx.resume(), speaker.resume()]);
      const table = new Table(ctx, speaker, stream, source, o);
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
    this.source.connect(mic);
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
    void this.speaker.resume().catch(() => {});
    const lock = await navigator.wakeLock?.request("screen").catch(() => null);
    if (this.off.signal.aborted) void lock?.release();
    else this.lock = lock ?? null;
  };

  private hear(chunk: Int16Array<ArrayBuffer>) {
    if (this.off.signal.aborted) return;
    // A call or a locked screen came in between. What was heard before it is not part of what comes now.
    if (Date.now() - this.lastChunkAt > NO_AUDIO_MS) this.send(this.cutter.flush(true));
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
    const piece = this.piece(pcm);
    if (!piece) return;
    // A failure here is quiet: the audio is kept and tried again when she taps.
    this.transcribe(piece).catch(() => {});
    this.pieces.push(piece);
  }

  /** The audio ended with the last chunk heard, which can be long before now. */
  private piece(pcm: Int16Array<ArrayBuffer> | null): Piece | null {
    const endedAt = this.lastChunkAt;
    if (!pcm || Date.now() - endedAt >= REMEMBER_MS) return null;
    return { pcm: new Blob([pcm]), startedAt: endedAt - (pcm.length / RATE) * 1000, endedAt, text: "", trying: null };
  }

  private async transcribe(piece: Piece) {
    if (!piece.pcm) return;
    piece.trying ??= this.words(piece.pcm, this.o.speaks)
      .then((text) => {
        piece.text = text;
        piece.pcm = null;
      })
      .finally(() => (piece.trying = null));
    return piece.trying;
  }

  private async words(pcm: Blob, lang: Lang) {
    const form = new FormData();
    form.set("pcm", pcm, "piece.pcm");
    form.set("elder", this.o.elder);
    form.set("names", this.o.names);
    form.set("lang", lang);
    const { text } = await (await this.post("/api/hear", form)).json();
    return String(text ?? "");
  }

  private async post(url: string, body: BodyInit) {
    const res = await fetch(url, {
      method: "POST",
      body,
      signal: stopsWith(this.off.signal, ANSWER_MS),
    });
    if (res.ok) return res;
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? `The server answered ${res.status}.`);
  }

  /** She tapped. */
  async whatHappened(): Promise<CatchUp> {
    this.forget();
    // The unfinished piece is read from a copy and goes on, so her tap never splits a sentence for the next one.
    const tail = this.piece(this.cutter.peek());
    const pieces = tail ? [...this.pieces, tail] : [...this.pieces];
    await Promise.all(pieces.map((p) => p.trying?.catch(() => {})));
    // If part of the last minute is still missing, say so rather than answer from half of it.
    await Promise.all(pieces.map((p) => this.transcribe(p)));
    this.shown = null;
    const heard = pieces
      .filter((p) => p.text)
      .map((p) => ({ text: p.text, start: p.startedAt / 1000, end: p.endedAt / 1000 }));
    if (!heard.length) return { clear: false, topic: "", quote: "", question: null, dropped: [] };
    const asked = JSON.stringify({ heard, elder: this.o.elder, names: this.o.names, speaks: this.o.speaks, reads: this.o.reads, answered: this.answered });
    const answer: CatchUp = await (await this.post("/api/answer", asked)).json();
    this.shown = answer.question && { heard: answer.question.heard, said: answer.askedAt ?? null };
    return answer;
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
    return this.words(new Blob(chunks), this.o.reads);
  }

  cancelReply() {
    this.reply = null;
  }

  private voice(text: string, lang: Lang) {
    const key = `${lang} ${text}`;
    let voice = this.voices.get(key);
    if (!voice) {
      voice = this.post("/api/speak", JSON.stringify({ text, lang, speaks: this.o.speaks, elder: this.o.elder }))
        .then((res) => res.arrayBuffer())
        .then((wav) => this.speaker.decodeAudioData(wav));
      this.voices.set(key, voice);
      voice.catch(() => this.voices.delete(key)); // so the next tap tries again
    }
    return voice;
  }

  /** Fetches the short replies early, so they play the moment she taps. They are in the language of the table. */
  prepare(texts: string[]) {
    for (const text of texts) void this.voice(text, this.o.speaks);
  }

  /**
   * Says it aloud. Finishes when the phone has stopped speaking, and fails if a call or a locked screen cut it off.
   * "lang": the one the text is in; the table hears it in its own.
   * "answers": this settles the question on her screen, so it is not shown again.
   */
  async say(text: string, lang: Lang, answers = true) {
    const audio = await this.voice(text, lang);
    await inTime(this.speaker.resume(), RESUME_MS);
    this.send(this.cutter.flush(true));
    const at = Date.now() / 1000;
    this.speaking = true;
    const source = this.speaker.createBufferSource();
    try {
      source.buffer = audio;
      source.connect(this.speaker.destination);
      const ended = new Promise<void>((done) => {
        source.onended = () => done();
        this.off.signal.addEventListener("abort", () => done(), { once: true });
      });
      source.start();
      await inTime(ended, audio.duration * 1000 + LATE_MS);
      if (answers && this.shown) this.answered = { ...this.shown, at };
      await new Promise((done) => setTimeout(done, ECHO_MS));
    } finally {
      source.disconnect(); // so a cut-off reply does not play later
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
