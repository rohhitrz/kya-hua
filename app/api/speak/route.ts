import { family, NO_KEY } from "@/lib/family";
import { refuse } from "@/lib/guard";
import { toLang } from "@/lib/languages";
import { speak } from "@/lib/speak";
import { translate } from "@/lib/translate";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_CHARS = 300;

/** The elder's reply in, speech out, in the language the family speaks. "lang" is the one the reply is written in. */
export async function POST(req: Request) {
  const no = refuse(req, "speak");
  if (no) return no;

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) return Response.json({ error: NO_KEY }, { status: 500 });

  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!/\p{L}/u.test(text)) return Response.json({ error: "Nothing to say." }, { status: 400 });
  if (text.length > MAX_CHARS) return Response.json({ error: "That reply is too long." }, { status: 413 });

  try {
    const speaks = toLang(body.speaks);
    const said = await translate(text, { apiKey, from: toLang(body.lang ?? body.speaks), to: speaks, signal: req.signal });
    const wav = await speak(said, { apiKey, lang: speaks, called: family(body.elder, "").called, signal: req.signal });
    return new Response(wav, { headers: { "content-type": "audio/wav", "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 502 });
  }
}
