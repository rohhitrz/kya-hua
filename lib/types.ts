/** Times are in seconds, on any clock, as long as one request uses the same one throughout. */
export type Utterance = { text: string; start: number | null; end: number | null };

export type CatchUp = {
  /** False when the talk was too unclear to say anything safe. */
  clear: boolean;
  topic: string;
  /** The topic as first written, in the language of the table. Only when "topic" is a translation of it. */
  topicSaid?: string;
  /** Exact words from the transcript that best show what was being said. */
  quote: string;
  /** A question put to the elder, or null. Only set when its exact words are in the transcript. "read": in her language, if that is another one. */
  question: { heard: string; read?: string } | null;
  /** About when the question was said, on the same clock as the utterances. */
  askedAt?: number;
  /** Set when the model claimed something the transcript does not contain. */
  dropped: string[];
};

/** One line of the NDJSON stream from /api/catch-up. */
export type StreamEvent =
  | { type: "final"; utterance: Utterance }
  | { type: "tapped" }
  | { type: "answer"; answer: CatchUp; hearingMs: number; thinkingMs: number }
  | { type: "error"; message: string };
