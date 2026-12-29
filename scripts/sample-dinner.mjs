// Makes the sample dinner in public/sample and the saved answers: lib/sampleAnswers.json in Hindi, and
// public/sample/answers in the other languages Dadi can read. "--translate" makes only those ("--translate ta te": only these two).
// The answers are what the app itself says for this recording, one for every second. None are edited by hand.
// Run from the repo root (uses a few rupees of Sarvam credit, and needs ffmpeg):
//   node --env-file=.env.local scripts/sample-dinner.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { catchUp, inHerLanguage } from "../lib/catchUp.ts";
import { family } from "../lib/family.ts";
import { LANGS } from "../lib/languages.ts";
import { CHUNK_MS, Cutter, rms } from "../lib/pieces.ts";
import { ELDER, LINES, NAMES, REPLIES } from "../lib/sampleDinner.ts";
import { speak } from "../lib/speak.ts";
import { transcribe } from "../lib/transcribe.ts";

const apiKey = process.env.SARVAM_API_KEY.trim();
const RATE = 16_000;
const REMEMBER = 60; // seconds, as on Dadi's screen
const WORK = process.env.WORK_DIR ?? "clips/sample-dinner"; // git-ignored; delete it to start afresh
const VOICES = {
  Mummy: ["sarika_hi_conversation", 1], Papa: ["amit_hi_conversational", 0.8], Riya: ["kavya_hi_conversational", 0.75],
  Chintu: ["kunal_hi_kids", 0.65], Chacha: ["rahul_hi_conversational", 0.6], // how loud: some seats are farther away
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const signal = AbortSignal.timeout(30 * 60_000);
fs.mkdirSync(WORK, { recursive: true });
fs.mkdirSync("public/sample", { recursive: true });

async function patiently(work) {
  for (let tries = 0; ; tries++) {
    try {
      const from = Date.now();
      return { value: await work(), ms: Date.now() - from };
    } catch (e) {
      if (tries >= 5) throw e;
      console.log("again:", e.message.slice(0, 100));
      await wait(15_000);
    }
  }
}

// 5. The same answers for an elder who reads another language, through the step the app uses
async function translateAnswers() {
  const { answers } = JSON.parse(fs.readFileSync("lib/sampleAnswers.json", "utf8"));
  fs.mkdirSync("public/sample/answers", { recursive: true });
  const only = process.argv.slice(2).filter((lang) => LANGS.includes(lang));
  for (const to of LANGS.filter((lang) => lang !== "hi" && (!only.length || only.includes(lang)))) {
    const done = new Map(); // the same words are asked for once
    const kinds = [...new Set(answers.map((a) => JSON.stringify([a.topic, a.question])))];
    await each(kinds, async (kind) => {
      const [topic, question] = JSON.parse(kind);
      if (topic || question) done.set(kind, await patiently(async () => {
        const got = await inHerLanguage({ topic, question }, { apiKey, from: "hi", to, signal });
        if ((topic && !got.topicSaid) || (question && !got.question.read)) throw new Error("one translation failed");
        return got;
      }));
    });
    const read = answers.map((a) => {
      const got = done.get(JSON.stringify([a.topic, a.question]));
      return got ? { ...a, ms: a.ms + got.ms, ...got.value } : a;
    });
    fs.writeFileSync(`public/sample/answers/${to}.json`, `${JSON.stringify(read)}\n`);
    console.log("answers in", to);
  }
}
if (process.argv.includes("--translate")) {
  await translateAnswers();
  process.exit();
}

// 1. The voices
async function voice(line, i) {
  const file = `${WORK}/${i}.wav`;
  if (!fs.existsSync(file)) {
    const { value } = await patiently(async () => {
      const res = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: { "api-subscription-key": apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          text: line.hi, language_code: "hi-IN", speaker: VOICES[line.who][0], model: "bulbul:v4-flash",
          speech_sample_rate: RATE, pace: 1.1, temperature: 0.9,
        }),
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      return Buffer.from((await res.json()).audios[0], "base64");
    });
    fs.writeFileSync(file, value);
  }
  const wav = fs.readFileSync(file);
  const from = wav.indexOf("data") + 8;
  const all = Float32Array.from({ length: (wav.length - from) >> 1 }, (_, k) => wav.readInt16LE(from + k * 2) / 32768);
  let a = 0;
  let b = all.length;
  while (a < b && Math.abs(all[a]) < 0.01) a++;
  while (b > a && Math.abs(all[b - 1]) < 0.01) b--;
  return all.slice(a, b);
}

// 2. The table: people overlap a little, the room echoes, a fan hums and plates clink
const loud = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length);
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const parts = await Promise.all(LINES.map(voice));
let t = 0.5;
const starts = parts.map((part, i) => {
  if (i) t += i % 3 === 2 ? -0.3 : 0.2;
  const at = t;
  t += part.length / RATE;
  return at;
});
const mix = new Float32Array(Math.ceil((t + 1.5) * RATE));
parts.forEach((part, i) => {
  const gain = (VOICES[LINES[i].who][1] / loud(part)) * 0.08;
  const at = Math.round(starts[i] * RATE);
  part.forEach((v, k) => (mix[at + k] += v * gain));
});
for (const [ms, g] of [[23, 0.17], [41, 0.14], [67, 0.1], [103, 0.07]]) {
  const d = Math.round((ms * RATE) / 1000);
  for (let k = mix.length - 1; k >= d; k--) mix[k] += mix[k - d] * g;
}
let low = 0;
let high = 0;
const fan = mix.map(() => {
  const w = random() * 2 - 1;
  low = 0.985 * low + 0.015 * w;
  high = 0.6 * high + 0.4 * w;
  return low * 4 + high * 0.12;
});
const hum = loud(mix) / loud(fan) / 10 ** (14 / 20); // voices 14 dB above the fan
fan.forEach((v, k) => (mix[k] += v * hum));
for (let n = 0; n < 9; n++) {
  const at = Math.floor(random() * (mix.length - 4000));
  const f = 2200 + random() * 3000;
  const g = 0.04 + random() * 0.08;
  for (let k = 0; k < 3500; k++)
    mix[at + k] += g * Math.exp(-k / 600) * (Math.sin((2 * Math.PI * f * k) / RATE) + 0.6 * Math.sin((2 * Math.PI * f * 1.51 * k) / RATE));
}
const peak = mix.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const pcm = Int16Array.from(mix, (v) => Math.round((v / peak) * 0.85 * 32767));
fs.writeFileSync(`${WORK}/dinner.pcm`, pcm);
const mp3 = (input, out) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...input, "-b:a", "64k", out]);
mp3(["-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", `${WORK}/dinner.pcm`], "public/sample/dinner.mp3");
const seconds = pcm.length / RATE;
console.log(`dinner: ${seconds.toFixed(1)} s`);
if (process.argv.includes("--voices")) process.exit();

// 3. Her replies, in the voice the app uses
for (const [text, url] of Object.entries(REPLIES)) {
  if (fs.existsSync(`public${url}`)) continue;
  const { value } = await patiently(() => speak(text, { apiKey, called: [ELDER], signal }));
  fs.writeFileSync(`${WORK}/reply.wav`, value);
  mp3(["-i", `${WORK}/reply.wav`], `public${url}`);
}

// 4. A tap at every second, through the same steps as lib/table.ts
const { called, others } = family(ELDER, NAMES);
const size = (RATE * CHUNK_MS) / 1000;
const cutter = new Cutter();
const pieces = []; // finished ones
const taps = [];
for (let at = 0; at + size <= pcm.length; at += size) {
  const now = (at + size) / RATE;
  const piece = (audio) => ({ audio, start: now - audio.length / RATE, end: now });
  const cut = cutter.push(pcm.slice(at, at + size));
  if (cut) pieces.push(piece(cut));
  if (Math.round(now * 10) % 10) continue;
  const open = cutter.peek();
  taps.push({ now, open: open && piece(open), done: pieces.filter((p) => now - p.end < REMEMBER) });
}

/** A few at a time: quick, and inside the account's limits (150 speech, 60 answer requests a minute). */
async function each(list, work) {
  const left = [...list];
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (left.length) await work(left.shift());
  }));
}
// The words are kept in WORK, so only the answers are asked for again when the prompt changes.
const wordsFile = `${WORK}/words.json`;
const words = fs.existsSync(wordsFile) ? JSON.parse(fs.readFileSync(wordsFile, "utf8")) : {};
const all = [...pieces, ...taps.flatMap((tap) => tap.open ?? [])];
const key = (p) => `${p.start.toFixed(1)}-${p.end.toFixed(1)}`;
await each(all.filter((p) => !words[key(p)]), async (p) => {
  const { value, ms } = await patiently(() => transcribe(new Blob([p.audio]), { apiKey, names: others, signal }));
  words[key(p)] = { text: value, ms };
});
fs.writeFileSync(wordsFile, JSON.stringify(words, null, 1));

const answers = [];
await each(taps, async ({ now, open, done }) => {
  const heard = [...done, ...(open ? [open] : [])]
    .map((p) => ({ text: words[key(p)].text, start: p.start, end: p.end }))
    .filter((p) => p.text);
  let ms = open ? words[key(open)].ms : 0;
  let answer = { clear: false, topic: "", quote: "", question: null };
  if (heard.length) {
    const read = await patiently(() => catchUp(heard, { apiKey, elder: called.join(","), names: others, signal }));
    ms += read.ms;
    answer = read.value;
  }
  const { clear, topic, quote, question } = answer;
  answers.push({ at: now, ms, clear, topic, quote, question });
});
answers.sort((a, b) => a.at - b.at);
for (const a of answers) console.log(a.at, `${a.ms}ms`, a.clear ? a.topic : "(could not hear)", "|", a.quote, "|", a.question?.heard ?? "-");
// How loud it is, ten times a second, as in lib/table.ts. The ring around her button moves with it.
const levels = Array.from({ length: Math.floor(pcm.length / size) }, (_, i) => {
  const level = rms(pcm.subarray(i * size, (i + 1) * size));
  return Number(Math.min(1, Math.max(0, Math.log10(Math.max(level, 1) / 60) / 2)).toFixed(2));
});
const saved = { seconds, starts: starts.map((s) => Number(s.toFixed(1))), levels, answers };
fs.writeFileSync("lib/sampleAnswers.json", `${JSON.stringify(saved)}\n`);
await translateAnswers();
