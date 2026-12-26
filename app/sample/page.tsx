import type { Metadata } from "next";
import { SampleDinner } from "./sample";

export const metadata: Metadata = {
  title: "Kya Hua? Sample dinner",
  description: "Try Dadi's one button on a sample dinner made with computer voices. No code, login or microphone needed.",
};

export default function Page() {
  return <SampleDinner />;
}
