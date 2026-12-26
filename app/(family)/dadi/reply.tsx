"use client";

import { useEffect, useRef, useState } from "react";
import type { Table } from "@/lib/table";
import css from "./dadi.module.css";

const YES = "हाँ।";
const NO = "नहीं।";
const AGAIN = "फिर से बोलो।";
/** The part of the table a reply needs. The sample dinner has its own. */
export type Speaker = Pick<Table, "prepare" | "startReply" | "endReply" | "cancelReply" | "say">;
const MAX_REPLY_MS = 14_000;

type Step =
  | { at: "choose"; note?: string }
  | { at: "recording" }
  | { at: "hearing" }
  | { at: "check"; text: string; note?: string }
  | { at: "speaking"; text: string }
  | { at: "said"; text: string };

/** She answers by tap or by voice, and the phone says it aloud. Her voice is shown to her before it is spoken. */
export function Reply({ table, canRecord, onBusy }: { table: Speaker; canRecord: boolean; onBusy: (busy: boolean) => void }) {
  const [step, setStep] = useState<Step>({ at: "choose" });
  const limit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    table.prepare([YES, NO, AGAIN]);
    return () => {
      clearTimeout(limit.current);
      table.cancelReply();
      onBusy(false);
    };
  }, [table, onBusy]);

  function go(next: Step) {
    onBusy(next.at !== "choose" && next.at !== "said");
    setStep(next);
  }

  function record() {
    table.startReply();
    limit.current = setTimeout(() => void finish(), MAX_REPLY_MS);
    go({ at: "recording" });
  }

  async function finish() {
    clearTimeout(limit.current);
    go({ at: "hearing" });
    try {
      const text = await table.endReply();
      go(text ? { at: "check", text } : { at: "choose", note: "ठीक से सुनाई नहीं दिया। फिर से बोलिए।" });
    } catch {
      go({ at: "choose", note: "अभी नहीं सुन पाया। फिर से बोलिए।" });
    }
  }

  async function say(text: string, retry: (note: string) => Step, answers = true) {
    go({ at: "speaking", text });
    try {
      await table.say(text, answers);
      go({ at: "said", text });
    } catch {
      go(retry("अभी नहीं बोल पाया। फिर से दबाइए।"));
    }
  }
  const tapReply = (text: string, answers = true) => void say(text, (note) => ({ at: "choose", note }), answers);

  if (step.at === "recording")
    return (
      <div className={css.reply}>
        <p>बोलिए, सुन रहा है</p>
        <button className={`${css.wide} ${css.recording}`} onClick={() => void finish()}>बोल लिया</button>
      </div>
    );
  if (step.at === "hearing") return <div className={css.reply}><p>देख रहे हैं…</p></div>;
  if (step.at === "check")
    return (
      <div className={css.reply}>
        <p>आपने कहा</p>
        <p className={css.said}>{step.text}</p>
        {step.note && <p>{step.note}</p>}
        <button className={`${css.wide} ${css.main}`} onClick={() => void say(step.text, (note) => ({ ...step, note }))}>सबको सुनाइए</button>
        {canRecord && <button onClick={record}>फिर से बोलें</button>}
        <button onClick={() => go({ at: "choose" })}>रहने दें</button>
      </div>
    );
  if (step.at === "speaking" || step.at === "said")
    return (
      <div className={css.reply}>
        <p>{step.at === "speaking" ? "सबको सुना रहा है" : "सबको सुना दिया"}</p>
        <p className={css.said}>{step.text}</p>
      </div>
    );
  return (
    <div className={css.reply}>
      {step.note && <p>{step.note}</p>}
      <button onClick={() => tapReply(YES)}>हाँ</button>
      <button onClick={() => tapReply(NO)}>नहीं</button>
      <button className={canRecord ? undefined : css.wide} onClick={() => tapReply(AGAIN, false)}>फिर से बोलो</button>
      {canRecord && <button className={css.main} onClick={record}>बोलकर जवाब</button>}
    </div>
  );
}
