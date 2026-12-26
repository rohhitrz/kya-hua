import type { Metadata, Viewport } from "next";
import { DadiScreen } from "./screen";

export const metadata: Metadata = {
  title: "क्या हुआ?",
  description: "One tap tells Dadi what the family is talking about, and whether someone asked her something.",
};
export const viewport: Viewport = { themeColor: "#e9f1ea" };

export default function Page() {
  return <DadiScreen />;
}
