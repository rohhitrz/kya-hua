"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Answer } from "@/app/(family)/dadi/answer";
import dadi from "@/app/(family)/dadi/dadi.module.css";
import type { Speaker } from "@/app/(family)/dadi/reply";
import { htmlLang, LANGS, LANGUAGES, toLang, type Lang } from "@/lib/languages";
import saved from "@/lib/sampleAnswers.json";
import { LINES, REPLIES } from "@/lib/sampleDinner";
import { buttonSize, SCREEN } from "@/lib/screenWords";
import type { CatchUp } from "@/lib/types";
import { Feedback } from "./feedback";
import css from "./sample.module.css";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;

type Saved = Omit<CatchUp, "dropped"> & { at: number; ms: number };

/** What the app said for a tap at this moment. Never from later than the tap, so nothing is given away early. */
const answerAt = (answers: Saved[], seconds: number) => answers.findLast((a) => a.at <= seconds + 0.05);

export function SampleDinner() {
  const dinner = useRef<HTMLAudioElement>(null);
  const voice = useRef<HTMLAudioElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const settled = useRef(false); // she has answered the question
  const dinners = useRef(0); // moves on when they start the dinner over
  const speaking = useRef<Promise<void>>(Promise.resolve()); // one reply at a time
  const tapped = useRef(0); // moves on at every tap and restart, so a late answer is not shown
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [answer, setAnswer] = useState<CatchUp | null>(null);
  const [replying, setReplying] = useState(false);
  const [problem, setProblem] = useState("");
  const [reads, setReads] = useState<Lang>("hi");
  const answers = useRef<Saved[]>(saved.answers);
  const words = SCREEN[reads];
  const started = playing || now > 0;
  const ended = now >= saved.seconds - 0.2;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const t = dinner.current?.currentTime ?? 0;
      setNow(t);
      screen.current?.style.setProperty("--level", String(saved.levels[Math.floor(t * 10)] ?? 0));
    }, 100);
    const ring = screen.current;
    return () => {
      clearInterval(timer);
      ring?.style.setProperty("--level", "0");
    };
  }, [playing]);

  function play() {
    setProblem("");
    dinner.current?.play().catch(() => setProblem("The recording could not play. Check your connection, then press Play again."));
  }

  /** The family still speaks Hindi. Only what Dadi reads changes. */
  async function changeReads(next: Lang) {
    const mine = ++tapped.current;
    setProblem("");
    setThinking(false);
    setAnswer(null);
    setReplying(false);
    try {
      let list: Saved[] = saved.answers;
      if (next !== "hi") {
        const res = await fetch(`/sample/answers/${next}.json`);
        if (!res.ok) throw new Error();
        const read: Saved[] = await res.json();
        list = read.map((a, i) => (a.topic ? { ...a, topicSaid: saved.answers[i].topic } : a));
      }
      if (tapped.current !== mine) return;
      answers.current = list;
      setReads(next);
    } catch {
      if (tapped.current === mine) setProblem("That language could not load. Check your connection, then choose it again.");
    }
  }

  function restart() {
    tapped.current++;
    dinners.current++;
    settled.current = false;
    voice.current?.pause();
    setThinking(false);
    setAnswer(null);
    setReplying(false);
    setNow(0);
    if (dinner.current) dinner.current.currentTime = 0;
    play();
  }

  async function tap() {
    if (thinking) return;
    const mine = ++tapped.current;
    const found = answerAt(answers.current, dinner.current?.currentTime ?? 0);
    setThinking(true);
    setAnswer(null);
    await new Promise((done) => setTimeout(done, found?.ms ?? 0)); // the wait it really took
    if (tapped.current !== mine) return;
    setThinking(false);
    setAnswer({
      clear: found?.clear ?? false,
      topic: found?.topic ?? "",
      topicSaid: found?.topicSaid,
      quote: found?.quote ?? "",
      question: settled.current ? null : (found?.question ?? null),
      dropped: [],
    });
  }

  // Her tap replies, from saved recordings. The dinner waits while the phone speaks.
  const speaker = useMemo<Speaker>(
    () => ({
      prepare() {},
      startReply() {},
      endReply: async () => "",
      cancelReply() {},
      async say(text, _lang, answers = true) {
        const player = voice.current;
        const table = dinner.current;
        if (!player || !table) return;
        const mine = dinners.current;
        // Another reply can still be playing if they changed the language and tapped again.
        const before = speaking.current;
        let over = () => {};
        speaking.current = new Promise((done) => (over = done));
        await before;
        if (dinners.current !== mine) return over();
        const goOn = !table.paused;
        table.pause();
        try {
          player.src = REPLIES[text];
          await player.play();
          await new Promise<void>((done, fail) => {
            player.onended = player.onpause = () => done();
            player.onerror = () => fail(new Error("The reply could not play."));
          });
          if (answers && player.ended && dinners.current === mine) settled.current = true;
        } finally {
          if (goOn && table.paused && dinners.current === mine) void table.play().catch(() => {});
          over();
        }
      },
    }),
    [],
  );

  return (
    <main className={css.page}>
      <header className={css.intro}>
        <h1>Kya Hua?</h1>
        <p className={css.label}>A sample dinner made with computer voices. This is not a real family.</p>
        <p>
          Dadi is hard of hearing. When everyone laughs and she misses it, she taps one button, <span lang="hi">क्या हुआ?</span> (“What
          happened?”), and reads what they are talking about.
        </p>
      </header>

      <div className={css.player}>
        <button className={css.play} onClick={() => (ended ? restart() : playing ? dinner.current?.pause() : play())}>
          {ended ? "Play again" : playing ? "Pause" : started ? "Go on" : "Play the dinner"}
        </button>
        <progress max={saved.seconds} value={now} aria-label="How much of the dinner has played" />
        <span className={css.time}>{clock(now)} of {clock(saved.seconds)}</span>
        {started && !ended && <button className={css.again} onClick={restart}>Start over</button>}
        <label className={css.reads}>
          Dadi reads in
          <select value={reads} onChange={(e) => void changeReads(toLang(e.target.value))}>
            {LANGS.map((lang) => <option key={lang} value={lang}>{lang === "en" ? "English" : `${LANGUAGES[lang].own} · ${LANGUAGES[lang].name}`}</option>)}
          </select>
        </label>
        {problem && <p className={css.problem} role="alert">{problem}</p>}
        <audio
          ref={dinner}
          src="/sample/dinner.mp3"
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setNow(saved.seconds);
          }}
        />
        <audio ref={voice} preload="none" />
      </div>

      <section className={css.phone} aria-label="Dadi's screen">
        <div ref={screen} className={dadi.table} data-inside="true" data-open={answer !== null}>
          <div className={dadi.top}>
            <p lang={htmlLang(reads)}>{playing ? words.listening : LANGUAGES[reads].own}</p>
          </div>
          {answer && (
            <Answer answer={answer} table={speaker} speaks="hi" reads={reads} canRecord={false} replying={replying} onReplying={setReplying} />
          )}
          <div className={dadi.press} hidden={replying}>
            <button className={dadi.big} style={buttonSize(reads)} lang={htmlLang(reads)} disabled={!started} aria-busy={thinking} onClick={() => void tap()}>
              {thinking ? words.thinking : words.button}
            </button>
          </div>
        </div>
      </section>

      <div className={css.more}>
        <h2>Try this</h2>
        <ol>
          <li>Press play, and tap <span lang={htmlLang(reads)}>{words.button}</span> when they laugh, at about 0:15.</li>
          <li>Tap again at about 0:26. Someone has asked Dadi something. Answer <span lang={htmlLang(reads)}>{words.yes}</span> (yes) or <span lang={htmlLang(reads)}>{words.no}</span> (no), and the phone says it aloud.</li>
          <li>Start over and tap in the first few seconds. It has not heard enough yet, so it says so and does not guess.</li>
          <li>Choose another language under “Dadi reads in”. The family still speaks Hindi, she reads her own language, and her answer is spoken to them in Hindi.</li>
        </ol>

        <details>
          <summary>Check it: what they really said</summary>
          <ol className={css.lines}>
            {LINES.map((line, i) => (
              <li key={i} aria-current={playing && now >= saved.starts[i] && now < (saved.starts[i + 1] ?? saved.seconds) ? "true" : undefined}>
                <span className={css.time}>{clock(saved.starts[i])}</span>
                <div>
                  <p lang="hi"><strong>{line.who}</strong> {line.hi}</p>
                  <p className={css.en}>{line.en}</p>
                </div>
              </li>
            ))}
          </ol>
        </details>

        <Feedback />

        <h2>What is real here</h2>
        <p>
          The answers are what this app said for this recording, saved for every second of it, with the time each one took. Nobody
          edited them. They are saved so that this page always works, and it sends nothing anywhere unless you
          choose to send your answers above.
        </p>
        <p>
          The app listened to the recording directly, not through a microphone, so a real table is harder. On the real screen Dadi can
          also answer in her own voice.
        </p>
        <p>
          <Link href="/dadi">Open the real screen</Link>. It listens to a real table through the microphone, and needs the family code.
        </p>
      </div>
    </main>
  );
}
