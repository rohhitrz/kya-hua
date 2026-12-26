import type { CatchUp } from "@/lib/types";
import css from "./dadi.module.css";
import { Reply, type Speaker } from "./reply";

type Props = {
  answer: CatchUp | null;
  problem?: string;
  table: Speaker | null;
  canRecord: boolean;
  replying: boolean;
  onReplying: (busy: boolean) => void;
};

/** What she reads after a tap. */
export function Answer({ answer, problem, table, canRecord, replying, onReplying }: Props) {
  return (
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
          {answer?.question && table && <Reply table={table} canRecord={canRecord} onBusy={onReplying} />}
        </>
      )}
    </section>
  );
}
