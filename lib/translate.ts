import { codeOf, type Lang } from "./languages.ts";

/**
 * The topic, a question put to her, or her reply, from one language to the other. https://docs.sarvam.ai/api-reference/text/translate-text
 * Only these are translated. On quick table talk it can swap people ("brother" became "sister"), so quotes stay as heard.
 */
export async function translate(text: string, o: { apiKey: string; from: Lang; to: Lang; signal: AbortSignal }) {
  if (o.from === o.to) return text;
  const base = process.env.SARVAM_BASE_URL ?? "https://api.sarvam.ai";
  const res = await fetch(`${base}/translate`, {
    method: "POST",
    headers: { "api-subscription-key": o.apiKey, "content-type": "application/json" },
    signal: AbortSignal.any([o.signal, AbortSignal.timeout(8_000)]),
    body: JSON.stringify({
      input: text,
      source_language_code: codeOf(o.from),
      target_language_code: codeOf(o.to),
      model: "sarvam-translate:v1",
    }),
  });
  if (!res.ok) {
    if (res.status === 402) throw new Error("Your Sarvam credits have run out.");
    if (res.status === 429) throw new Error("Sarvam's rate limit was reached. Wait a minute and try again.");
    throw new Error(`Sarvam translation error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const out = String((await res.json())?.translated_text ?? "").trim();
  if (!out) throw new Error("Sarvam returned no translation.");
  return out;
}
