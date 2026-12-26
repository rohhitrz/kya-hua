import { unlock } from "@/lib/guard";

export const runtime = "nodejs";

/** The family code in, a pass for this browser out. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  return unlock(req, String(body?.code ?? "").slice(0, 200));
}
