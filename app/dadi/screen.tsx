"use client";

import { useEffect, useRef, useState } from "react";
import { Table, type Trouble } from "@/lib/table";
import type { CatchUp } from "@/lib/types";
import { Reply } from "./reply";
import css from "./dadi.module.css";

const SAVED = "kya-hua-family";

export function DadiScreen() {
  const [elder, setElder] = useState("Dadi");
  const [names, setNames] = useState("");
  const [on, setOn] = useState(false);
  const [opening, setOpening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [answer, setAnswer] = useState<CatchUp | null>(null);
  const [trouble, setTrouble] = useState<Trouble>(null);
  const [problem, setProblem] = useState("");
  const [replying, setReplying] = useState(false);
  const table = useRef<Table | null>(null);
  const screen = useRef<HTMLElement>(null);
  const attempt = useRef(0); // moves on at every start, stop and exit, so a late microphone is not kept

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED) ?? "null");
      if (saved?.elder) setElder(saved.elder);
      if (saved?.names) setNames(saved.names);
    } catch {}
    return () => {
      attempt.current++;
      table.current?.close();
      table.current = null;
    };
  }, []);

  async function start() {
    const mine = ++attempt.current;
    setProblem("");
    setOpening(true);
    try {
      localStorage.setItem(SAVED, JSON.stringify({ elder, names }));
    } catch {}
    try {
      table.current?.close();
      table.current = null;
      const opened = await Table.open({
        elder,
        names,
        onLevel: (level) => screen.current?.style.setProperty("--level", level.toFixed(2)),
        onTrouble: setTrouble,
      });
      if (attempt.current !== mine) return opened.close();
      table.current = opened;
      setTrouble(null);
      setReplying(false);
      setAnswer(null); // what was said before the gap is gone
      setOn(true);
    } catch (e) {
      if (attempt.current !== mine) return;
      const blocked = e instanceof DOMException && e.name === "NotAllowedError";
      setProblem(
        blocked
          ? "The microphone is blocked. Allow it for this page in the browser settings, then start again."
          : `Could not start listening. ${e instanceof Error ? e.message : ""}`,
      );
      setOn(false);
    }
    setOpening(false);
  }

  function stop() {
    attempt.current++;
    table.current?.close();
    table.current = null;
    setOpening(false);
    setOn(false);
    setAnswer(null);
    setReplying(false);
    setProblem("");
    setTrouble(null);
  }

  async function tap() {
    const now = table.current;
    if (!now || thinking) return;
    setThinking(true);
    setProblem("");
    setAnswer(null);
    try {
      const result = await now.whatHappened();
      if (table.current === now) setAnswer(result);
    } catch (e) {
      if (table.current === now) setProblem(e instanceof Error ? e.message : "Something went wrong.");
    }
    setThinking(false);
  }

  if (!on)
    return (
      <main className={css.setup}>
        <h1 lang="hi">क्या हुआ?</h1>
        <p>
          Put this phone in the middle of the table. When she misses something, she taps one button and reads what the
          family is talking about.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void start();
          }}
        >
          <label>
            What does the family call her?
            <input value={elder} onChange={(e) => setElder(e.target.value)} maxLength={40} required autoComplete="off" />
            <small>If there is more than one name, use commas: Dadi, Amma</small>
          </label>
          <label>
            Who else is at the table? (optional)
            <input value={names} onChange={(e) => setNames(e.target.value)} placeholder="Riya, Chintu" maxLength={200} autoComplete="off" />
          </label>
          <button disabled={opening}>{opening ? "Opening the microphone…" : "Start listening"}</button>
        </form>
        {problem && <p className={css.problem} role="alert">{problem}</p>}
        <p className={css.note}>
          Tell everyone at the table that it is listening. Speech is sent to Sarvam to be turned into text. This app keeps
          only the last minute, on this phone, and forgets it when you stop.
        </p>
      </main>
    );

  const open = answer !== null || problem !== "";
  return (
    <main ref={screen} className={css.table} data-open={open} data-trouble={trouble !== null}>
      <div className={css.top}>
        <p lang="hi" role="status">
          {trouble === "muted" ? "माइक बंद है" : trouble === "stopped" ? "सुनना रुक गया है" : "घर की बातें सुन रहा है"}
        </p>
        <button className={css.stop} lang="hi" onClick={stop}>बंद करें</button>
      </div>

      {open && (
        <section className={css.answer} lang="hi" aria-live="polite">
          {problem ? (
            <>
              <p className={css.topic}>अभी नहीं बता पाया। फिर से दबाइए।</p>
              <p className={css.small} lang="en">{problem}</p>
            </>
          ) : (
            <>
              {/* While she replies, only the question and her reply are on screen. */}
              {!replying && <p className={css.topic}>{answer?.clear ? answer.topic : "ठीक से सुनाई नहीं दिया।"}</p>}
              {!replying && answer?.clear && <blockquote>“{answer.quote}”</blockquote>}
              {answer?.question && (
                <div className={css.asked}>
                  <p>आपसे पूछा</p>
                  <strong>{answer.question.heard}</strong>
                </div>
              )}
              {answer?.question && table.current && (
                <Reply table={table.current} canRecord={!trouble} onBusy={setReplying} />
              )}
            </>
          )}
        </section>
      )}

      <div className={css.press} hidden={replying}>
        {trouble ? (
          <button className={css.big} lang="hi" disabled={opening} onClick={() => void start()}>फिर से सुनें</button>
        ) : (
          <button className={css.big} lang="hi" aria-busy={thinking} onClick={() => void tap()}>
            {thinking ? "देख रहे हैं…" : "क्या हुआ?"}
          </button>
        )}
      </div>
    </main>
  );
}
