"use client";

import { useState } from "react";
import css from "./sample.module.css";

const QUESTIONS = [
  { id: "topic", hi: "क्या पता चला कि सब किस बात पर हँस रहे थे?", en: "Could you tell what they were laughing about?", options: ["हाँ", "थोड़ा", "नहीं"] },
  { id: "asked", hi: "किसी ने दादी से क्या पूछा?", en: "What did someone ask Dadi?", options: ["और दाल चाहिए?", "मेले चलोगी?", "पता नहीं चला"] },
  { id: "read", hi: "क्या अक्षर आराम से पढ़ पाए?", en: "Could you read the words easily?", options: ["हाँ", "थोड़ा", "नहीं"] },
  { id: "use", hi: "क्या घर पर इसे इस्तेमाल करेंगे?", en: "Would you use this at home?", options: ["हाँ", "शायद", "नहीं"] },
  { id: "who", hi: "किसने इस्तेमाल किया?", en: "Who tried it?", options: ["60+, कम सुनाई देता है", "60+, ठीक सुनाई देता है", "60 से कम उम्र"] },
];

/** The answers become a message the tester sends to whoever shared the link. The app itself sends and keeps nothing. */
export function Feedback() {
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [hard, setHard] = useState("");
  const [copied, setCopied] = useState("");
  const complete = QUESTIONS.every((q) => picked[q.id]);

  const message = [
    "Kya Hua? sample dinner",
    ...QUESTIONS.map((q) => `${q.hi} ${picked[q.id] ?? "-"}`),
    ...(hard.trim() ? [`क्या मुश्किल लगा: ${hard.trim()}`] : []),
  ].join("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied("Copied. Paste it in a message.");
    } catch {
      setCopied("Could not copy. Use WhatsApp, or send a screenshot.");
    }
  }

  return (
    <section className={css.feedback}>
      <h2><span lang="hi">कैसा लगा?</span> How was it?</h2>
      <p>Five taps, then send the answers to the person who shared this link. This page does not keep them.</p>
      {QUESTIONS.map((q) => (
        <fieldset key={q.id}>
          <legend><span lang="hi">{q.hi}</span> <small>{q.en}</small></legend>
          <div className={css.options} lang="hi">
            {q.options.map((o) => (
              <label key={o}>
                <input
                  type="radio"
                  name={q.id}
                  checked={picked[q.id] === o}
                  onChange={() => {
                    setPicked((all) => ({ ...all, [q.id]: o }));
                    setCopied("");
                  }}
                />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className={css.hard}>
        <span><span lang="hi">क्या मुश्किल लगा?</span> <small>What was hard? (optional)</small></span>
        <textarea
          rows={2}
          maxLength={400}
          value={hard}
          onChange={(e) => {
            setHard(e.target.value);
            setCopied("");
          }}
        />
      </label>
      {complete ? (
        <div className={css.send}>
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <button onClick={() => void copy()}>Copy</button>
        </div>
      ) : (
        <p>Answer all five to send.</p>
      )}
      <p role="status">{copied}</p>
    </section>
  );
}
