import { family, NO_KEY } from "@/lib/family";
import { refuse } from "@/lib/guard";
import { toLang } from "@/lib/languages";
import { transcribe } from "@/lib/transcribe";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BYTES = 20 * 32_000; // pieces are cut at 16 s

/** One piece of live talk in, its words out. Nothing is stored. */
export async function POST(req: Request) {
  const no = refuse(req, "hear");
  if (no) return no;

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) return Response.json({ error: NO_KEY }, { status: 500 });

  const form = await req.formData().catch(() => null);
  const pcm = form?.get("pcm");
  if (!(pcm instanceof Blob) || !pcm.size) return Response.json({ error: "No audio." }, { status: 400 });
  if (pcm.size > MAX_BYTES) return Response.json({ error: "That piece is too long." }, { status: 413 });

  const { others } = family(form?.get("elder"), form?.get("names"));
  try {
    // Her own name is not passed as a hint: it makes Saaras hear "Dadi" in "दाई" or "daddy".
    // Nothing is filtered here: "दादी!" may be the start of a question, and "जी" may be her whole reply.
    return Response.json({ text: await transcribe(pcm, { apiKey, names: others, lang: toLang(form?.get("lang")), signal: req.signal }) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 502 });
  }
}
