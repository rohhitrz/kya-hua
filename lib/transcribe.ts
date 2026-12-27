import { codeOf, type Lang } from "./languages.ts";

/**
 * One short piece of table talk -> text, with Saaras v4 over REST (30 s limit per call).
 * Live listening sends pieces instead of holding one long socket open, so a dropped
 * connection costs one retry, not the whole dinner.
 * https://docs.sarvam.ai/api-reference/speech-to-text/transcribe
 */
export async function transcribe(pcm: Blob, o: { apiKey: string; names: string[]; lang?: Lang; signal: AbortSignal }) {
  const form = new FormData();
  form.set("file", pcm, "piece.pcm");
  form.set("input_audio_codec", "pcm_s16le"); // 16 kHz mono
  form.set("model", "saaras:v4");
  form.set("language_code", codeOf(o.lang ?? "hi"));
  form.set("mode", "codemix");
  if (o.names.length) form.set("keyterms", JSON.stringify(o.names));

  const base = process.env.SARVAM_BASE_URL ?? "https://api.sarvam.ai";
  const res = await fetch(`${base}/speech-to-text`, {
    method: "POST",
    headers: { "api-subscription-key": o.apiKey },
    signal: AbortSignal.any([o.signal, AbortSignal.timeout(15_000)]),
    body: form,
  });
  if (!res.ok) {
    if (res.status === 402) throw new Error("Your Sarvam credits have run out.");
    if (res.status === 429) throw new Error("Sarvam's rate limit was reached. Wait a minute and try again.");
    throw new Error(`Sarvam speech-to-text error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  return String((await res.json())?.transcript ?? "").trim();
}
