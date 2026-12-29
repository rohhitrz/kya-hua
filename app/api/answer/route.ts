import { catchUp } from "@/lib/catchUp";
import { family, NO_KEY } from "@/lib/family";
import { refuse } from "@/lib/guard";
import { toLang } from "@/lib/languages";
import type { Utterance } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 40;

const seconds = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const utterance = (u: unknown): Utterance => {
  const { text, start, end } = (typeof u === "object" && u ? u : { text: u }) as Record<string, unknown>;
  return { text: String(text ?? "").slice(0, 2000), start: seconds(start), end: seconds(end) };
};

/** The elder tapped: the last minute of heard text in, what she should see out. */
export async function POST(req: Request) {
  const no = refuse(req, "answer");
  if (no) return no;

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) return Response.json({ error: NO_KEY }, { status: 500 });

  const body = await req.json().catch(() => null);
  const heard: unknown = body?.heard;
  if (!Array.isArray(heard) || heard.length > 30)
    return Response.json({ error: "Nothing to read." }, { status: 400 });

  const { called, others } = family(body.elder, body.names);
  const at = seconds(body.answered?.at);
  const answered = at === null ? null : { heard: String(body.answered.heard ?? "").slice(0, 2000), said: seconds(body.answered.said), at };
  try {
    const answer = await catchUp(heard.map(utterance), {
      apiKey, elder: called.join(","), names: others, speaks: toLang(body.speaks), reads: toLang(body.reads ?? body.speaks), answered, signal: req.signal,
    });
    return Response.json(answer);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 502 });
  }
}
