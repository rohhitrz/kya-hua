"use client";

import { useEffect, useRef, useState } from "react";
import { toPcm } from "@/lib/audio";
import { htmlLang, LANGUAGES, type Lang } from "@/lib/languages";
import { SCREEN } from "@/lib/screenWords";
import type { CatchUp, StreamEvent, Utterance } from "@/lib/types";
import { invented, MAX_SECONDS, missed, needsMark, NEEDED, verdict, type Marked } from "@/lib/verdict";
import { Choose, NameHelp } from "../choose";

type Clip = {
  id: string;
  name: string;
  url: string;
  pcm: Blob;
  seconds: number;
  asked: boolean | null;
  status: "ready" | "listening" | "thinking" | "done" | "error";
  heard: Utterance[];
  answer: CatchUp | null;
  hearingMs: number;
  thinkingMs: number;
  topicRight: boolean | null;
  questionRight: boolean | null;
  error: string;
  /** The languages it was tested in. */
  speaks: Lang;
  reads: Lang;
};

const RECORD_SECONDS = 40;
/** Read from the clock, because browsers slow timers down while another tab is in front. */
let recordingEndsAt = 0;
const BLANK = {
  heard: [], answer: null, hearingMs: 0, thinkingMs: 0,
  topicRight: null, questionRight: null, error: "",
} satisfies Partial<Clip>;

export default function TableTest() {
  const [elder, setElder] = useState("Dadi, Amma");
  const [names, setNames] = useState("");
  const [speaks, setSpeaks] = useState<Lang>("hi");
  const [reads, setReads] = useState<Lang>("hi");
  const [starting, setStarting] = useState(false);
  const [clips, setClips] = useState<Clip[]>([]);
  const [problem, setProblem] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const attempt = useRef(0); // moves on at every recording and when the page closes, so a late microphone is not kept
  const busy = useRef(false);
  const count = useRef(0);

  const patch = (id: string, change: Partial<Clip> | ((c: Clip) => Partial<Clip>)) =>
    setClips((all) =>
      all.map((c) => (c.id === id ? { ...c, ...(typeof change === "function" ? change(c) : change) } : c)),
    );

  async function add(files: { blob: Blob; name: string }[]) {
    setProblem("");
    for (const { blob, name } of files) {
      try {
        const { pcm, seconds } = await toPcm(blob);
        if (seconds > 90) throw new Error("Keep each clip under 90 seconds.");
        if (seconds < 1) throw new Error("That clip is shorter than one second.");
        setClips((all) => [
          ...all,
          { id: crypto.randomUUID(), name, url: URL.createObjectURL(blob), pcm, seconds, asked: null, status: "ready", speaks, reads, ...BLANK },
        ]);
      } catch (e) {
        setProblem(`${name}: ${e instanceof Error ? e.message : "could not be added."}`);
      }
    }
  }

  /** As on Dadi's screen: the second choice follows the first until it is changed. */
  function changeSpeaks(next: Lang) {
    if (elder === (speaks === "hi" ? "Dadi, Amma" : LANGUAGES[speaks].elder)) setElder(next === "hi" ? "Dadi, Amma" : LANGUAGES[next].elder);
    if (reads === speaks) setReads(next);
    setSpeaks(next);
  }

  useEffect(
    () => () => {
      attempt.current++;
      if (recorder.current?.state === "recording") recorder.current.stop();
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function record() {
    if (busy.current) return; // a second click while the microphone opens
    busy.current = true;
    setStarting(true);
    const mine = ++attempt.current;
    setProblem("");
    let stream: MediaStream | undefined;
    try {
      // Browser clean-up is off so the test hears the room as it really is.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
      });
      const tracks = stream.getTracks();
      if (attempt.current !== mine) return tracks.forEach((t) => t.stop());
      const r = new MediaRecorder(stream);
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        tracks.forEach((t) => t.stop());
        recorder.current = null;
        if (attempt.current !== mine) return; // the page was closed
        setLeft(null);
        void add([{ blob: new Blob(parts, { type: r.mimeType }), name: `Recording ${++count.current}` }]);
      };
      recorder.current = r;
      r.start();
      recordingEndsAt = Date.now() + RECORD_SECONDS * 1000;
      setLeft(RECORD_SECONDS);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      setProblem("The microphone is blocked. Allow it in the browser, or add audio files instead.");
    } finally {
      busy.current = false;
      setStarting(false);
    }
  }

  useEffect(() => {
    if (left === null) return;
    if (left <= 0) {
      recorder.current?.stop();
      return;
    }
    const t = setTimeout(() => setLeft(Math.min(left - 1, Math.ceil((recordingEndsAt - Date.now()) / 1000))), 1000);
    return () => clearTimeout(t);
  }, [left]);

  async function run(clip: Clip) {
    const { id } = clip;
    patch(id, { ...BLANK, status: "listening", speaks, reads });
    try {
      const form = new FormData();
      form.set("pcm", clip.pcm, "clip.pcm");
      form.set("elder", elder);
      form.set("names", names);
      form.set("speaks", speaks);
      form.set("reads", reads);
      const res = await fetch("/api/catch-up", { method: "POST", body: form });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? `The server answered ${res.status}.`);
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let ended = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const e = JSON.parse(line) as StreamEvent;
          if (e.type === "final") patch(id, (c) => ({ heard: [...c.heard, e.utterance] }));
          else if (e.type === "tapped") patch(id, { status: "thinking" });
          else if (e.type === "error") throw new Error(e.message);
          else {
            ended = true;
            patch(id, { status: "done", answer: e.answer, hearingMs: e.hearingMs, thinkingMs: e.thinkingMs });
          }
        }
      }
      if (!ended) throw new Error("The connection stopped before an answer came back.");
    } catch (e) {
      patch(id, { status: "error", error: e instanceof Error ? e.message : "Something went wrong." });
    }
  }

  function remove(clip: Clip) {
    URL.revokeObjectURL(clip.url);
    setClips((all) => all.filter((c) => c.id !== clip.id));
  }

  const who = elder.split(",")[0].trim() || "Dadi";
  const waiting = clips.filter((c) => c.asked !== null && (c.status === "ready" || c.status === "error"));
  const score = verdict(clips.filter((c) => c.status === "done").map(marked));

  return (
    <main>
      <header>
        <h1>Kya Hua?</h1>
        <p>
          Can Sarvam follow a real family table well enough to tell {who} what everyone is talking about? Add {NEEDED} clips of
          about 40 seconds, then mark each answer right or wrong.
        </p>
      </header>

      <section className="setup" aria-label="Setup">
        <label>
          The family speaks
          <Choose value={speaks} onChange={changeSpeaks} />
        </label>
        <label>
          She reads
          <Choose value={reads} onChange={setReads} />
        </label>
        <label>
          What is she called at home?
          <input value={elder} onChange={(e) => setElder(e.target.value)} maxLength={40} />
          <NameHelp typed={elder} speaks={speaks} />
        </label>
        <label>
          Names said at the table (optional)
          <input value={names} onChange={(e) => setNames(e.target.value)} placeholder="Riya, Chintu" />
        </label>
        <div className="add">
          <label className="button">
            Add audio files
            <input
              type="file"
              accept="audio/*,video/mp4,.m4a"
              multiple
              onChange={(e) => {
                void add([...(e.target.files ?? [])].map((f) => ({ blob: f, name: f.name })));
                e.target.value = "";
              }}
            />
          </label>
          {left === null ? (
            <button disabled={starting} onClick={() => void record()}>Record {RECORD_SECONDS} seconds</button>
          ) : (
            <button className="recording" onClick={() => recorder.current?.stop()}>
              Stop recording ({left}s left)
            </button>
          )}
        </div>
        <p className="note">
          Record only people who have agreed. Clips are sent to Sarvam to be transcribed. This app doesn&apos;t save them,
          and they disappear when you reload.
        </p>
        {problem && <p className="problem" role="alert">{problem}</p>}
      </section>

      {clips.length > 0 && (
        <section aria-label="Clips">
          <div className="bar">
            <h2>{clips.length} {clips.length === 1 ? "clip" : "clips"}</h2>
            <button className="primary" disabled={!waiting.length} onClick={() => waiting.forEach((c) => void run(c))}>
              {waiting.length ? `Test ${waiting.length} ${waiting.length === 1 ? "clip" : "clips"}` : clips.some((c) => c.asked === null) ? "Answer Yes or No on each clip" : "All tested"}
            </button>
          </div>
          <ol className="clips">
            {clips.map((c) => (
              <li key={c.id}>
                <div className="cliphead">
                  <strong>{c.name}</strong>
                  <span>{Math.round(c.seconds)}s</span>
                  <audio controls src={c.url} preload="metadata" />
                  <button
                    className="quiet"
                    disabled={c.status === "listening" || c.status === "thinking"}
                    onClick={() => remove(c)}
                    aria-label={`Remove ${c.name}`}
                  >
                    Remove
                  </button>
                </div>
                <Choice
                  label={`Does someone ask ${who} a question in this clip?`}
                  value={c.asked}
                  disabled={c.status === "listening" || c.status === "thinking"}
                  onChange={(asked) => patch(c.id, { asked, questionRight: null })}
                />
                <Result clip={c} who={who} patch={(p) => patch(c.id, p)} retry={() => void run(c)} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {clips.some((c) => c.status === "done") && (
        <section className={`score ${score.result}`} aria-live="polite">
          <h2>
            {score.result === "pass" ? "Pass: build Kya Hua?" : score.result === "fail" ? "Fail: switch to the backup" : "Not decided yet"}
          </h2>
          <dl>
            <div><dt>Topic right</dt><dd>{score.topics} of {clips.filter((c) => c.status === "done").length}</dd><small>need 4 of 5</small></div>
            <div><dt>Invented or wrong questions</dt><dd>{score.invented}</dd><small>need 0</small></div>
            <div><dt>Typical wait after tapping</dt><dd>{score.medianSeconds.toFixed(1)}s</dd><small>need {MAX_SECONDS}s or less</small></div>
            <div><dt>Questions missed</dt><dd>{score.missed}</dd><small>worth fixing, not a fail</small></div>
          </dl>
          {score.result === "waiting" && <p>Test at least {NEEDED} clips and mark every answer.</p>}
        </section>
      )}
    </main>
  );
}

function marked(c: Clip): Marked {
  return {
    asked: c.asked === true,
    foundQuestion: !!c.answer?.question,
    topicRight: c.topicRight,
    questionRight: c.questionRight,
    waitMs: c.hearingMs + c.thinkingMs,
  };
}

function Result({ clip: c, who, patch, retry }: { clip: Clip; who: string; patch: (p: Partial<Clip>) => void; retry: () => void }) {
  if (c.status === "ready") return null;
  if (c.status === "error")
    return (
      <p className="problem" role="alert">
        {c.error} <button className="quiet" onClick={retry}>Try again</button>
      </p>
    );

  const m = marked(c);
  return (
    <div className="result">
      <div className="heard">
        <h3>{c.status === "listening" ? "Listening" : "What Sarvam heard"}</h3>
        <p lang={htmlLang(c.speaks)}>
          {c.heard.map((u, i) => <span key={i}>{u.text} </span>)}
          {!c.heard.length && (c.status === "done" ? "Nothing." : "…")}
        </p>
      </div>
      <div className="answer">
        <h3>What {who} would see</h3>
        {!c.answer ? (
          <p className="partial">{c.status === "thinking" ? "Tapped. Working it out…" : "Taps when the clip ends"}</p>
        ) : (
          <>
            <p className="topic" lang={htmlLang(c.reads)}>{c.answer.clear ? c.answer.topic : SCREEN[c.reads].unheard}</p>
            {c.answer.clear && c.answer.topicSaid && <p className="time" lang={htmlLang(c.speaks)}>{c.answer.topicSaid}</p>}
            {c.answer.clear && <blockquote lang={htmlLang(c.speaks)}>{c.answer.quote}</blockquote>}
            {c.answer.question && (
              <p className="asked" lang={htmlLang(c.answer.question.read ? c.reads : c.speaks)}>
                “{c.answer.question.read ?? c.answer.question.heard}”
              </p>
            )}
            {c.answer.question?.read && (
              <p className="time" lang={htmlLang(c.speaks)}>
                “{c.answer.question.heard}”
              </p>
            )}
            <p className="time">
              {((c.hearingMs + c.thinkingMs) / 1000).toFixed(1)}s after tapping ({(c.hearingMs / 1000).toFixed(1)}s hearing,{" "}
              {(c.thinkingMs / 1000).toFixed(1)}s thinking)
            </p>
            {c.answer.dropped.length > 0 && (
              <p className="time">Hidden because nobody called her by name: {c.answer.dropped.join("; ")}</p>
            )}
            <Choice label="Is the topic right?" value={c.topicRight} onChange={(topicRight) => patch({ topicRight })} />
            {m.asked && m.foundQuestion && (
              <Choice label={`Is that what ${who} was asked?`} value={c.questionRight} onChange={(questionRight) => patch({ questionRight })} />
            )}
            {invented(m) && <p className="problem">{m.asked ? "Wrong question." : `Invented: nobody asked ${who} anything.`}</p>}
            {missed(m) && <p className="problem">Missed the question to {who}.</p>}
            {!needsMark(m) && <button className="quiet" onClick={retry}>Test again</button>}
          </>
        )}
      </div>
    </div>
  );
}

function Choice({ label, value, onChange, disabled }: { label: string; value: boolean | null; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="choice" role="group" aria-label={label}>
      <span>{label}</span>
      <button aria-pressed={value === true} disabled={disabled} onClick={() => onChange(true)}>Yes</button>
      <button aria-pressed={value === false} disabled={disabled} onClick={() => onChange(false)}>No</button>
    </div>
  );
}
