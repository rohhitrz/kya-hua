export const NEEDED = 5;
export const TOPICS_NEEDED = 4;
export const MAX_SECONDS = 3;

export type Marked = {
  asked: boolean; // did someone really ask the elder something?
  foundQuestion: boolean;
  topicRight: boolean | null;
  questionRight: boolean | null;
  waitMs: number;
};

/** A question counts as invented if nobody asked one, or if the one shown is wrong. */
export const invented = (c: Marked) => c.foundQuestion && (!c.asked || c.questionRight === false);
export const missed = (c: Marked) => c.asked && !c.foundQuestion;
export const needsMark = (c: Marked) =>
  c.topicRight === null || (c.asked && c.foundQuestion && c.questionRight === null);

export function verdict(clips: Marked[]) {
  const waits = clips.map((c) => c.waitMs).sort((a, b) => a - b);
  const mid = waits.length >> 1;
  const median = !waits.length ? 0 : waits.length % 2 ? waits[mid] : (waits[mid - 1] + waits[mid]) / 2;
  const topics = clips.filter((c) => c.topicRight).length;
  const inventedCount = clips.filter(invented).length;
  const ready = clips.length >= NEEDED && !clips.some(needsMark);
  const share = clips.length ? topics / clips.length : 0;
  return {
    topics,
    invented: inventedCount,
    missed: clips.filter(missed).length,
    medianSeconds: median / 1000,
    result: !ready
      ? ("waiting" as const)
      : share >= TOPICS_NEEDED / NEEDED && inventedCount === 0 && median <= MAX_SECONDS * 1000
        ? ("pass" as const)
        : ("fail" as const),
  };
}
