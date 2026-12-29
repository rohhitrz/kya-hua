import { createHash, createHmac, timingSafeEqual } from "node:crypto";

type Head = { get(name: string): string | null };

const COOKIE = "kya-hua-family";
const DAYS_30 = 30 * 24 * 60 * 60;
const MIN_CODE = 8;
/** Calls a minute for the whole family: they share one code and one pot of credits. A live table needs about 8 "hear". */
const PER_MINUTE = { hear: 40, answer: 20, speak: 30, "catch-up": 10 };
/** Tries at the code: few from one address, so a stranger cannot use up the family's, and a ceiling for all of them together. */
const TRIES = { each: 10, all: 300 };

const code = () => {
  const set = process.env.FAMILY_CODE?.trim() ?? "";
  return set.length >= MIN_CODE ? set : null;
};
export const hasCode = () => code() !== null;

const pass = (secret: string) => createHmac("sha256", secret).update("kya-hua family pass").digest("hex");
const hash = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

/**
 * Without a code, the app opens only under `next dev`, in a browser on the same computer.
 * Another device could forge these headers, so `npm run dev` also listens on localhost only.
 */
function onThisComputer(h: Head) {
  const from = (h.get("x-forwarded-for") ?? "").split(",").map((ip) => ip.trim());
  return (
    process.env.NODE_ENV === "development" &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h.get("x-forwarded-host") ?? h.get("host") ?? "") &&
    from.every((ip) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip))
  );
}

export function allowed(h: Head) {
  const secret = code();
  if (!secret) return onThisComputer(h);
  const cookie = (h.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return !!cookie && same(cookie.slice(COOKIE.length + 1), pass(secret));
}

const calls = new Map<string, number[]>();

/** Kept in memory, so it counts per server process. */
function tooMany(what: string, most: number) {
  const now = Date.now();
  const recent = (calls.get(what) ?? []).filter((t) => now - t < 60_000);
  const full = recent.length >= most;
  if (!full) recent.push(now);
  calls.set(what, recent);
  return full;
}

/** The address the nearest proxy saw. Earlier ones in the list can be made up. One IPv6 home has many, so only its first half counts. */
function caller(h: Head) {
  const ip = (h.get("x-forwarded-for") ?? "").split(",").at(-1)!.trim();
  return ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
}

function tooManyTries(h: Head) {
  for (const [key, times] of calls) if (key.startsWith("unlock ") && Date.now() - times.at(-1)! >= 60_000) calls.delete(key);
  return tooMany(`unlock ${caller(h)}`, TRIES.each) || tooMany("unlock", TRIES.all);
}

const no = (status: number, error: string) => Response.json({ error }, { status });

/** Another website must not use a signed-in family's browser, or this computer, to spend the credits. */
function fromElsewhere(h: Head) {
  const origin = h.get("origin");
  if (!origin) return false;
  return !URL.canParse(origin) || new URL(origin).host !== (h.get("x-forwarded-host") ?? h.get("host"));
}

/** Every route that spends Sarvam credits asks this first. null: go ahead. */
export function refuse(req: Request, what: keyof typeof PER_MINUTE) {
  if (fromElsewhere(req.headers)) return no(403, "This request came from another website.");
  if (!allowed(req.headers)) return no(401, "This page is locked. Reload it and enter the family code.");
  if (hasCode() && tooMany(what, PER_MINUTE[what])) return no(429, "Too many requests. Wait a minute and try again.");
  return null;
}

/** The right code buys a 30-day pass, kept in a cookie that page scripts cannot read. */
export function unlock(req: Request, tried: string) {
  if (fromElsewhere(req.headers)) return no(403, "This request came from another website.");
  const secret = code();
  if (!secret) return no(503, `Set FAMILY_CODE (${MIN_CODE} characters or more) on the server first.`);
  if (tooManyTries(req.headers)) return no(429, "Too many tries. Wait a minute and try again.");
  if (!same(tried.trim(), secret)) return no(401, "That code is not right.");
  const secure = req.headers.get("x-forwarded-proto") === "https" ? "; Secure" : "";
  return Response.json(
    { ok: true },
    { headers: { "set-cookie": `${COOKIE}=${pass(secret)}; Path=/; Max-Age=${DAYS_30}; HttpOnly; SameSite=Strict${secure}` } },
  );
}
