import WebSocket from "ws";
import type { Utterance } from "./types";

const CHUNK_MS = 100;
const CHUNK_BYTES = 3200; // 100 ms of 16 kHz mono 16-bit audio
const FINISH_TIMEOUT_MS = 20_000;
const MIN_PIECE = 80; // chunks: 8 s
const MAX_PIECE = 160; // chunks: 16 s

type Options = {
  apiKey: string;
  names: string[];
  signal: AbortSignal;
  onPartial: (text: string) => void;
  onFinal: (utterance: Utterance) => void;
  /** Called once the last chunk is sent: the moment the elder would tap. */
  onAudioEnd: () => void;
};

/**
 * Plays a clip into Saaras Realtime at normal speed, so the result matches a live table.
 * https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming
 */
export function listen(pcm: Buffer, o: Options): Promise<void> {
  const base = (process.env.SARVAM_BASE_URL ?? "https://api.sarvam.ai").replace(/^http/, "ws");
  const query = new URLSearchParams({
    model: "saaras:v4",
    language_code: "hi-IN",
    mode: "codemix",
    stream_type: "balanced",
    sample_rate: "16000",
    encoding: "linear16",
    return_timestamps: "true",
    endpointing: "manual", // see quietMoment()
  });
  if (o.names.length) query.set("keyterms", JSON.stringify(o.names));

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${base}/speech-to-text-realtime/ws?${query}`, {
      headers: { "api-subscription-key": o.apiKey },
    });
    let timer: NodeJS.Timeout | undefined;
    let settled = false;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      o.signal.removeEventListener("abort", abort);
      if (ws.readyState === WebSocket.CONNECTING) ws.terminate();
      else ws.close(1000);
      if (error) reject(error);
      else resolve();
    };
    const abort = () => finish(new Error("Stopped."));
    if (o.signal.aborted) return abort();
    o.signal.addEventListener("abort", abort);

    ws.on("open", () => {
      const startedAt = Date.now();
      let sent = 0;
      let loudness: number[] = [];
      ws.send(JSON.stringify({ event: "speech_start" }));
      const sendNext = () => {
        if (settled) return;
        const offset = sent * CHUNK_BYTES;
        if (offset >= pcm.length) {
          ws.send(JSON.stringify({ event: "end" }));
          o.onAudioEnd();
          timer = setTimeout(
            () => finish(new Error("Sarvam did not finish the transcript within 20 seconds.")),
            FINISH_TIMEOUT_MS,
          );
          return;
        }
        const chunk = pcm.subarray(offset, offset + CHUNK_BYTES);
        ws.send(JSON.stringify({ event: "audio_input", audio: chunk.toString("base64") }));
        sent++;
        loudness.push(rms(chunk));
        if (quietMoment(loudness)) {
          ws.send(JSON.stringify({ event: "speech_end" }));
          ws.send(JSON.stringify({ event: "speech_start" }));
          loudness = [];
        }
        timer = setTimeout(sendNext, Math.max(0, startedAt + sent * CHUNK_MS - Date.now()));
      };
      sendNext();
    });

    ws.on("message", (raw) => {
      if (settled) return;
      let m: Record<string, unknown>;
      try {
        m = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (m.event === "transcript.partial") o.onPartial(String(m.text ?? ""));
      else if (m.event === "transcript.final") {
        const text = String(m.text ?? "").trim();
        if (text) o.onFinal({ text, start: seconds(m.start_s), end: seconds(m.end_s) });
      } else if (m.event === "session.end") finish();
      else if (m.event === "error" && m.is_fatal) finish(new Error(explain(m)));
    });

    ws.on("unexpected-response", (_req, res) =>
      finish(new Error(explain({ status_code: res.statusCode, message: res.statusMessage }))),
    );
    ws.on("error", (e) => finish(new Error(`Could not reach Sarvam speech-to-text: ${e.message}`)));
    ws.on("close", (code, reason) =>
      finish(new Error(`Sarvam closed the connection early (${code}) ${reason.toString()}`.trim())),
    );
  });
}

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

function rms(chunk: Buffer) {
  let sum = 0;
  const n = chunk.length >> 1;
  for (let i = 0; i < n; i++) sum += chunk.readInt16LE(i * 2) ** 2;
  return Math.sqrt(sum / (n || 1));
}

const seconds = (v: unknown) => (v == null || Number.isNaN(Number(v)) ? null : Number(v));

function explain(m: Record<string, unknown>) {
  const status = Number(m.status_code);
  if (m.code === "invalid_subscription_key" || status === 401 || status === 403)
    return "Sarvam rejected the API key. Check SARVAM_API_KEY in .env.local.";
  if (status === 402) return "Your Sarvam credits have run out.";
  if (status === 429) return "Sarvam's rate limit was reached. Wait a minute and try again.";
  return `Sarvam speech-to-text error: ${String(m.message ?? m.code ?? status)}`;
}
