"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Answer } from "@/app/(family)/dadi/answer";
import dadi from "@/app/(family)/dadi/dadi.module.css";
import type { Speaker } from "@/app/(family)/dadi/reply";
import saved from "@/lib/sampleAnswers.json";
import { LINES, REPLIES } from "@/lib/sampleDinner";
import type { CatchUp } from "@/lib/types";
import { Feedback } from "./feedback";
import css from "./sample.module.css";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;

/** What the app said for a tap at this moment. Never from later than the tap, so nothing is given away early. */
const answerAt = (seconds: number) => saved.answers.findLast((a) => a.at <= seconds + 0.05);

export function SampleDinner() {
  const dinner = useRef<HTMLAudioElement>(null);
  const voice = useRef<HTMLAudioElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const settled = useRef(false); // she has answered the question
  const tapped = useRef(0); // moves on at every tap and restart, so a late answer is not shown
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [answer, setAnswer] = useState<CatchUp | null>(null);
  const [replying, setReplying] = useState(false);
  const [problem, setProblem] = useState("");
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

  function restart() {
    tapped.current++;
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
    const found = answerAt(dinner.current?.currentTime ?? 0);
    setThinking(true);
    setAnswer(null);
    await new Promise((done) => setTimeout(done, found?.ms ?? 0)); // the wait it really took
    if (tapped.current !== mine) return;
    setThinking(false);
    setAnswer({
      clear: found?.clear ?? false,
      topic: found?.topic ?? "",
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
      async say(text, answers = true) {
        const player = voice.current;
        const table = dinner.current;
        if (!player || !table) return;
        const goOn = !table.paused;
        const mine = tapped.current; // changes if they start the dinner over
        table.pause();
        try {
          player.src = REPLIES[text];
          await player.play();
          await new Promise<void>((done, fail) => {
            player.onended = player.onpause = () => done();
            player.onerror = () => fail(new Error("The reply could not play."));
          });
          if (answers && tapped.current === mine) settled.current = true;
        } finally {
          if (goOn && table.paused && tapped.current === mine) void table.play().catch(() => {});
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
            <p lang="hi">{playing ? "घर की बातें सुन रहा है" : "नमूना"}</p>
          </div>
          {answer && (
            <Answer answer={answer} table={speaker} canRecord={false} replying={replying} onReplying={setReplying} />
          )}
          <div className={dadi.press} hidden={replying}>
            <button className={dadi.big} lang="hi" disabled={!started} aria-busy={thinking} onClick={() => void tap()}>
              {thinking ? "देख रहे हैं…" : "क्या हुआ?"}
            </button>
          </div>
        </div>
      </section>

      <div className={css.more}>
        <h2>Try this</h2>
        <ol>
          <li>Press play, and tap <span lang="hi">क्या हुआ?</span> when they laugh, at about 0:15.</li>
          <li>Tap again at about 0:26. Someone has asked Dadi something. Answer <span lang="hi">हाँ</span> (yes) or <span lang="hi">नहीं</span> (no), and the phone says it aloud.</li>
          <li>Start over and tap in the first few seconds. It has not heard enough yet, so it says so and does not guess.</li>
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
