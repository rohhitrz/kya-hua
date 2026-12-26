import { headers } from "next/headers";
import { allowed, hasCode } from "@/lib/guard";
import { Unlock } from "../unlock";

/** Everything in here can spend Sarvam credits, so it needs the family code. /sample is outside: it spends none. */
export default async function FamilyLayout({ children }: { children: React.ReactNode }) {
  // The API routes check this too: they are what spends credits.
  return allowed(await headers()) ? children : <Unlock ready={hasCode()} />;
}
