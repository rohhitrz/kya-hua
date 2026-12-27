import type { Metadata } from "next";
import { Anek_Bangla, Anek_Kannada, Anek_Malayalam, Anek_Odia, Anek_Telugu, Mukta, Mukta_Mahee, Mukta_Malar, Mukta_Vaani } from "next/font/google";
import "./globals.css";

const mukta = Mukta({ subsets: ["devanagari", "latin"], weight: ["400", "600", "700"] });

// Mukta has no letters for the other scripts. A phone fetches one of these only when its script is on screen.
const gujarati = Mukta_Vaani({ subsets: ["gujarati"], weight: ["400", "700"], preload: false });
const punjabi = Mukta_Mahee({ subsets: ["gurmukhi"], weight: ["400", "700"], preload: false });
const tamil = Mukta_Malar({ subsets: ["tamil"], weight: ["400", "700"], preload: false });
const bengali = Anek_Bangla({ subsets: ["bengali"], preload: false });
const kannada = Anek_Kannada({ subsets: ["kannada"], preload: false });
const malayalam = Anek_Malayalam({ subsets: ["malayalam"], preload: false });
const odia = Anek_Odia({ subsets: ["oriya"], preload: false });
const telugu = Anek_Telugu({ subsets: ["telugu"], preload: false });
const fonts = [mukta, gujarati, punjabi, tamil, bengali, kannada, malayalam, odia, telugu];
// Only the first name of each: its stand-in font would otherwise catch the letters of the next.
const family = [...fonts.map((f) => f.style.fontFamily.split(",")[0]), "system-ui", "sans-serif"].join(", ");

export const metadata: Metadata = {
  title: "Kya Hua?",
  description: "One tap tells Dadi, who is hard of hearing, what the family is talking about.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: family }}>{children}</body>
    </html>
  );
}
