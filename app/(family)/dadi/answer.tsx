import { htmlLang, type Lang } from "@/lib/languages";
import { SCREEN } from "@/lib/screenWords";
import type { CatchUp } from "@/lib/types";
import css from "./dadi.module.css";
import { Reply, type Speaker } from "./reply";

type Props = {
  answer: CatchUp | null;
  problem?: string;
  table: Speaker | null;
  speaks: Lang;
  reads: Lang;
  canRecord: boolean;
  replying: boolean;
  onReplying: (busy: boolean) => void;
};

/** What she reads after a tap. */
export function Answer({ answer, problem, table, speaks, reads, canRecord, replying, onReplying }: Props) {
  const words = SCREEN[reads];
  const asked = answer?.question;
  return (
    <section className={css.answer} data-two={speaks !== reads} lang={htmlLang(reads)} aria-live="polite">
      {problem ? (
        <>
          <p className={css.topic}>{words.failed}</p>
          <p className={css.small} lang="en">{problem}</p>
        </>
      ) : (
        <>
          {/* While she replies, only the question and her reply are on screen. */}
          {!replying && (
            <p className={css.topic} lang={answer?.clear && speaks !== reads && !answer.topicSaid ? htmlLang(speaks) : undefined}>
              {answer?.clear ? answer.topic : words.unheard}
            </p>
          )}
          {/* A translation can be a little wrong, so the family can check it. */}
          {!replying && answer?.clear && answer.topicSaid && <p className={css.small} lang={htmlLang(speaks)}>{answer.topicSaid}</p>}
          {!replying && answer?.clear && <blockquote lang={htmlLang(speaks)}>“{answer.quote}”</blockquote>}
          {asked && (
            <div className={css.asked}>
              <p>{words.asked}</p>
              <strong lang={asked.read ? undefined : htmlLang(speaks)}>{asked.read ?? asked.heard}</strong>
              {asked.read && <p className={css.original} lang={htmlLang(speaks)}>“{asked.heard}”</p>}
            </div>
          )}
          {asked && table && <Reply table={table} speaks={speaks} reads={reads} canRecord={canRecord} onBusy={onReplying} />}
        </>
      )}
    </section>
  );
}
