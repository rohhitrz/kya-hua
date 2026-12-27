"use client";

import { useEffect, useRef, useState } from "react";
import { htmlLang, LANGS, LANGUAGES, toLang, type Lang } from "@/lib/languages";
import { buttonSize, SCREEN } from "@/lib/screenWords";
import { Table, type Trouble } from "@/lib/table";
import type { CatchUp } from "@/lib/types";
import { Answer } from "./answer";
import css from "./dadi.module.css";

const SAVED = "kya-hua-family";

function Choose({ value, onChange }: { value: Lang; onChange: (lang: Lang) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(toLang(e.target.value))}>
      {LANGS.map((lang) => <option key={lang} value={lang}>{LANGUAGES[lang].name === LANGUAGES[lang].own ? "English" : `${LANGUAGES[lang].own} · ${LANGUAGES[lang].name}`}</option>)}
    </select>
  );
}

export function DadiScreen() {
  const [elder, setElder] = useState("Dadi");
  const [names, setNames] = useState("");
  const [speaks, setSpeaks] = useState<Lang>("hi");
  const [reads, setReads] = useState<Lang>("hi");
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

  const words = SCREEN[reads];

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED) ?? "null");
      if (saved?.elder) setElder(saved.elder);
      if (saved?.names) setNames(saved.names);
      setSpeaks(toLang(saved?.speaks));
      setReads(toLang(saved?.reads ?? saved?.speaks));
    } catch {}
    return () => {
      attempt.current++;
      table.current?.close();
      table.current = null;
    };
  }, []);

  /** Most families read what they speak, so the second choice follows the first until it is changed. */
  function changeSpeaks(next: Lang) {
    if (elder === LANGUAGES[speaks].elder) setElder(LANGUAGES[next].elder);
    if (reads === speaks) setReads(next);
    setSpeaks(next);
  }

  async function start() {
    const mine = ++attempt.current;
    setProblem("");
    setOpening(true);
    try {
      localStorage.setItem(SAVED, JSON.stringify({ elder, names, speaks, reads }));
    } catch {}
    try {
      table.current?.close();
      table.current = null;
      const opened = await Table.open({
        elder,
        names,
        speaks,
        reads,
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
        <h1 lang={htmlLang(reads)}>{words.button}</h1>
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
          <div className={css.pair}>
            <label>
              The family speaks
              <Choose value={speaks} onChange={changeSpeaks} />
            </label>
            <label>
              She reads
              <Choose value={reads} onChange={setReads} />
            </label>
          </div>
          <label>
            What does the family call her?
            <input value={elder} onChange={(e) => setElder(e.target.value)} maxLength={40} required autoComplete="off" />
            <small>If there is more than one name, use commas: {speaks === "hi" ? "Dadi, Amma" : `${LANGUAGES[speaks].elder}, Amma`}</small>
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
        <p lang={htmlLang(reads)} role="status">
          {trouble === "muted" ? words.muted : trouble === "stopped" ? words.stopped : words.listening}
        </p>
        <button className={css.stop} lang={htmlLang(reads)} onClick={stop}>{words.stop}</button>
      </div>

      {open && (
        <Answer
          answer={answer}
          problem={problem}
          table={table.current}
          speaks={speaks}
          reads={reads}
          canRecord={!trouble}
          replying={replying}
          onReplying={setReplying}
        />
      )}

      <div className={css.press} hidden={replying}>
        {trouble ? (
          <button className={css.big} style={buttonSize(reads)} lang={htmlLang(reads)} disabled={opening} onClick={() => void start()}>{words.resume}</button>
        ) : (
          <button className={css.big} style={buttonSize(reads)} lang={htmlLang(reads)} aria-busy={thinking} onClick={() => void tap()}>
            {thinking ? words.thinking : words.button}
          </button>
        )}
      </div>
    </main>
  );
}
