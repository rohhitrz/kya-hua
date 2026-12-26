import { catchUp } from "@/lib/catchUp";
import { family, NO_KEY } from "@/lib/family";

export const runtime = "nodejs";
export const maxDuration = 40;

/** The elder tapped: the last minute of heard text in, what she should see out. */
export async function POST(req: Request) {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) return Response.json({ error: NO_KEY }, { status: 500 });

  const body = await req.json().catch(() => null);
  const heard: unknown = body?.heard;
  if (!Array.isArray(heard) || heard.length > 30)
    return Response.json({ error: "Nothing to read." }, { status: 400 });

  const { called, others } = family(body.elder, body.names);
  const utterances = heard.map((t) => ({ text: String(t).slice(0, 2000), start: null, end: null }));
  try {
    const answer = await catchUp(utterances, { apiKey, elder: called.join(","), names: others, signal: req.signal });
    return Response.json(answer);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 502 });
  }
}
