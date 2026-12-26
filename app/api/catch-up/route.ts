import { catchUp, onlyNames } from "@/lib/catchUp";
import { family } from "@/lib/family";
import { Cutter } from "@/lib/pieces";
import { transcribe } from "@/lib/transcribe";
import type { StreamEvent } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 90 * 32_000; // 90 seconds
const CHUNK = 1600; // samples: 100 ms

/** A recorded clip goes through the same cutting and checks as the live microphone on /dadi. */
export async function POST(req: Request) {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey)
    return Response.json(
      { error: "No API key yet. Add SARVAM_API_KEY to .env.local, then restart the app." },
      { status: 500 },
    );

  const form = await req.formData().catch(() => null);
  const file = form?.get("pcm");
  if (!(file instanceof Blob) || file.size < 32_000)
    return Response.json({ error: "That clip is shorter than one second." }, { status: 400 });
  if (file.size > MAX_BYTES)
    return Response.json({ error: "Keep each clip under 90 seconds." }, { status: 413 });

  const bytes = await file.arrayBuffer();
  const samples = new Int16Array(bytes, 0, bytes.byteLength >> 1);
  const { called, others } = family(form?.get("elder"), form?.get("names"));

  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort());

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (e: StreamEvent) => {
        if (!stop.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      };
      try {
        const cutter = new Cutter();
        const pieces: Int16Array<ArrayBuffer>[] = [];
        for (let at = 0; at < samples.length; at += CHUNK) {
          const piece = cutter.push(samples.slice(at, at + CHUNK));
          if (piece) pieces.push(piece);
        }
        const last = cutter.flush();
        const hear = (piece: Int16Array<ArrayBuffer>) =>
          transcribe(new Blob([piece]), { apiKey, names: others, signal: stop.signal });

        const heard = await Promise.all(pieces.map(hear));
        // At a real table those were done while people talked. Only the last piece is still to come when she taps.
        const tappedAt = Date.now();
        send({ type: "tapped" });
        if (last) heard.push(await hear(last));
        const heardAt = Date.now();

        const utterances = heard
          .filter((text) => !onlyNames(text, [...called, ...others]))
          .map((text) => ({ text, start: null, end: null }));
        for (const utterance of utterances) send({ type: "final", utterance });
        const answer = await catchUp(utterances, { apiKey, elder: called.join(","), names: others, signal: stop.signal });
        send({
          type: "answer",
          answer,
          hearingMs: heardAt - tappedAt,
          thinkingMs: Date.now() - heardAt,
        });
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "Something went wrong." });
      }
      if (!stop.signal.aborted) controller.close();
    },
    cancel: () => stop.abort(),
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
