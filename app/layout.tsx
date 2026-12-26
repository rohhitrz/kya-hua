import type { Metadata } from "next";
import { Mukta } from "next/font/google";
import { headers } from "next/headers";
import { allowed, hasCode } from "@/lib/guard";
import "./globals.css";
import { Unlock } from "./unlock";

const mukta = Mukta({ subsets: ["devanagari", "latin"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "Kya Hua? Table test",
  description: "Can Sarvam follow a real family dinner?",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The API routes check this too: they are what spends credits.
  const open = allowed(await headers());
  return (
    <html lang="en">
      <body className={mukta.className}>{open ? children : <Unlock ready={hasCode()} />}</body>
    </html>
  );
}
