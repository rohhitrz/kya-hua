import { catchUp } from "@/lib/catchUp";
import { listen } from "@/lib/listen";
import type { StreamEvent, Utterance } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 180;

const MAX_BYTES = 90 * 32_000; // 90 seconds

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

  const pcm = Buffer.from(await file.arrayBuffer());
  const elder = String(form?.get("elder") ?? "").trim().slice(0, 40) || "Dadi";
  const others = String(form?.get("names") ?? "")
    .split(",")
    .map((n) => n.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 20);

  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort());

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (e: StreamEvent) => {
        if (!stop.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      };
      try {
        const utterances: Utterance[] = [];
        let tappedAt = 0;
        await listen(pcm, {
          apiKey,
          names: others, // not hers: as a hint it makes Saaras hear "Dadi" in "दाई" or "daddy"
          signal: stop.signal,
          onPartial: (text) => send({ type: "partial", text }),
          onFinal: (utterance) => {
            utterances.push(utterance);
            send({ type: "final", utterance });
          },
          onAudioEnd: () => {
            tappedAt = Date.now();
            send({ type: "tapped" });
          },
        });
        const heardAt = Date.now();
        const answer = await catchUp(utterances, {
          apiKey,
          elder,
          names: others,
          signal: stop.signal,
        });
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
