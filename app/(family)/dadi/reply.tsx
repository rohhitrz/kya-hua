"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/languages";
import { aloud, SCREEN } from "@/lib/screenWords";
import type { Table } from "@/lib/table";
import css from "./dadi.module.css";

/** The part of the table a reply needs. The sample dinner has its own. */
export type Speaker = Pick<Table, "prepare" | "startReply" | "endReply" | "cancelReply" | "say">;
const MAX_REPLY_MS = 14_000;

type Props = { table: Speaker; speaks: Lang; reads: Lang; canRecord: boolean; onBusy: (busy: boolean) => void };

type Step =
  | { at: "choose"; note?: string }
  | { at: "recording" }
  | { at: "hearing" }
  | { at: "check"; text: string; note?: string }
  | { at: "speaking"; text: string }
  | { at: "said"; text: string };

/** She answers by tap or by voice, and the phone says it aloud. Her voice is shown to her before it is spoken. */
export function Reply({ table, speaks, reads, canRecord, onBusy }: Props) {
  const words = SCREEN[reads];
  const [step, setStep] = useState<Step>({ at: "choose" });
  const limit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    table.prepare([aloud(speaks, "yes"), aloud(speaks, "no"), aloud(speaks, "again")]);
    return () => {
      clearTimeout(limit.current);
      table.cancelReply();
      onBusy(false);
    };
  }, [table, speaks, onBusy]);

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
      go(text ? { at: "check", text } : { at: "choose", note: words.notHeard });
    } catch {
      go({ at: "choose", note: words.cannotHear });
    }
  }

  /** "shown" is what she reads; "text" is what is spoken, or translated first. */
  async function say(shown: string, text: string, lang: Lang, retry: (note: string) => Step, answers = true) {
    go({ at: "speaking", text: shown });
    try {
      await table.say(text, lang, answers);
      go({ at: "said", text: shown });
    } catch {
      go(retry(words.cannotSpeak));
    }
  }
  const tapReply = (reply: "yes" | "no" | "again") =>
    void say(aloud(reads, reply), aloud(speaks, reply), speaks, (note) => ({ at: "choose", note }), reply !== "again");

  if (step.at === "recording")
    return (
      <div className={css.reply}>
        <p>{words.speaking}</p>
        <button className={`${css.wide} ${css.recording}`} onClick={() => void finish()}>{words.done}</button>
      </div>
    );
  if (step.at === "hearing") return <div className={css.reply}><p>{words.thinking}</p></div>;
  if (step.at === "check")
    return (
      <div className={css.reply}>
        <p>{words.youSaid}</p>
        <p className={css.said}>{step.text}</p>
        {step.note && <p>{step.note}</p>}
        <button className={`${css.wide} ${css.main}`} onClick={() => void say(step.text, step.text, reads, (note) => ({ ...step, note }))}>{words.tellAll}</button>
        {canRecord && <button onClick={record}>{words.sayAgain}</button>}
        <button onClick={() => go({ at: "choose" })}>{words.cancel}</button>
      </div>
    );
  if (step.at === "speaking" || step.at === "said")
    return (
      <div className={css.reply}>
        <p>{step.at === "speaking" ? words.telling : words.told}</p>
        <p className={css.said}>{step.text}</p>
      </div>
    );
  return (
    <div className={css.reply}>
      {step.note && <p>{step.note}</p>}
      <button onClick={() => tapReply("yes")}>{words.yes}</button>
      <button onClick={() => tapReply("no")}>{words.no}</button>
      <button className={canRecord ? undefined : css.wide} onClick={() => tapReply("again")}>{words.again}</button>
      {canRecord && <button className={css.main} onClick={record}>{words.speak}</button>}
    </div>
  );
}
