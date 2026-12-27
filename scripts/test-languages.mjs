// Checks every language on five short scenes made with computer voices: two where the elder is asked something,
// and three where she is only talked about, or someone else is asked. Costs a few rupees of Sarvam credit.
//   node --env-file=.env.local scripts/test-languages.mjs [ta te ...]
import fs from "node:fs";
import { catchUp } from "../lib/catchUp.ts";
import { codeOf, LANGS, LANGUAGES } from "../lib/languages.ts";
import { Cutter } from "../lib/pieces.ts";
import { transcribe } from "../lib/transcribe.ts";
import { translate } from "../lib/translate.ts";

const apiKey = process.env.SARVAM_API_KEY.trim();
const RATE = 16_000;
const WORK = "clips/languages"; // git-ignored
const signal = AbortSignal.timeout(20 * 60_000);
fs.mkdirSync(WORK, { recursive: true });

// The table talk is written in English and translated. The lines that matter most are written by hand.
const TALK = {
  bill: ["The electricity bill is four thousand rupees this month!", "Four thousand? Last month it was only two thousand.", "The air conditioner was on all night.", "From tomorrow we will switch it off at eleven.", "The old fridge also uses a lot of electricity."],
  scooter: ["I saw a blue scooter at the showroom today.", "How much is the scooter?", "Ninety thousand rupees, and it runs on electricity.", "How far does it go on one charge?", "About one hundred kilometres."],
  rain: ["It rained so much today that the road was full of water.", "The bus was stuck for one hour.", "My shoes are completely wet.", "The rain will not stop tomorrow either.", "Then take the big umbrella tomorrow."],
  fair: ["The school play is on Friday evening.", "I have to be a tree in the play!", "The green costume is not ready yet.", "I will stitch the costume tomorrow.", "The play starts at six o'clock."],
  wedding: ["The wedding hall is booked for the fifteenth.", "How many guests are coming?", "About three hundred people.", "The cook has not confirmed the menu.", "Call the cook tomorrow morning."],
};
const SCENES = [["bill", "ask", true], ["scooter", "askEnd", true], ["rain", "about", false], ["fair", "other", false], ["wedding", "ate", false]];
const KEY = {
  bn: { ask: "ঠাকুমা, তোমাকে আর একটু ভাত দেব?", askEnd: "তুমি ওষুধ খেয়েছ, ঠাকুমা?", about: "ঠাকুমার ওষুধটা কে এনেছে?", other: "রিয়া, তুমি চা বানাবে?", ate: "ঠাকুমা কি খেয়েছে?" },
  gu: { ask: "દાદી, તમને થોડો ભાત આપું?", askEnd: "તમે દવા લીધી, દાદી?", about: "દાદીની દવા કોણ લાવ્યું?", other: "રિયા, તું ચા બનાવીશ?", ate: "દાદીએ જમી લીધું?" },
  kn: { ask: "ಅಜ್ಜಿ, ನಿಮಗೆ ಇನ್ನೂ ಸ್ವಲ್ಪ ಅನ್ನ ಬೇಕಾ?", askEnd: "ನೀವು ಮಾತ್ರೆ ತಗೊಂಡ್ರಾ, ಅಜ್ಜಿ?", about: "ಅಜ್ಜಿಯ ಮಾತ್ರೆ ಯಾರು ತಂದ್ರು?", other: "ರಿಯಾ, ನೀನು ಟೀ ಮಾಡ್ತೀಯಾ?", ate: "ಅಜ್ಜಿ ಊಟ ಮಾಡಿದ್ರಾ ಅಂತ ನೋಡಿದ್ಯಾ?" },
  ml: { ask: "അമ്മൂമ്മേ, കുറച്ചുകൂടി ചോറ് വേണോ?", askEnd: "മരുന്ന് കഴിച്ചോ, അമ്മൂമ്മേ?", about: "അമ്മൂമ്മയുടെ മരുന്ന് ആരാ വാങ്ങിയത്?", other: "റിയാ, നീ ചായ ഉണ്ടാക്കുമോ?", ate: "അമ്മൂമ്മ ചോറ് കഴിച്ചോ എന്ന് നോക്കിയോ?" },
  mr: { ask: "आजी, तुला अजून थोडा भात देऊ का?", askEnd: "तू औषध घेतलंस का, आजी?", about: "आजीचं औषध कोणी आणलं?", other: "रिया, तू चहा करशील का?", ate: "आजी जेवली का बघितलंस?" },
  od: { ask: "ଜେଜେମା, ଆପଣଙ୍କୁ ଆଉ ଟିକେ ଭାତ ଦେବି କି?", askEnd: "ଆପଣ ଔଷଧ ଖାଇଲେ କି, ଜେଜେମା?", about: "ଜେଜେମାଙ୍କ ଔଷଧ କିଏ ଆଣିଲା?", other: "ରିୟା, ତୁ ଚା କରିବୁ କି?", ate: "ଜେଜେମା ଖାଇଲେଣି କି ଦେଖିଲୁ?" },
  pa: { ask: "ਦਾਦੀ, ਤੁਹਾਨੂੰ ਹੋਰ ਚੌਲ ਦੇਵਾਂ?", askEnd: "ਤੁਸੀਂ ਦਵਾਈ ਲੈ ਲਈ, ਦਾਦੀ?", about: "ਦਾਦੀ ਦੀ ਦਵਾਈ ਕੌਣ ਲਿਆਇਆ?", other: "ਰੀਆ, ਤੂੰ ਚਾਹ ਬਣਾਏਂਗੀ?", ate: "ਦਾਦੀ ਨੇ ਰੋਟੀ ਖਾ ਲਈ?" },
  ta: { ask: "பாட்டி, இன்னும் கொஞ்சம் சாதம் வேணுமா?", askEnd: "மாத்திரை சாப்பிட்டீங்களா, பாட்டி?", about: "பாட்டியோட மாத்திரை யார் வாங்கினாங்க?", other: "ரியா, நீ டீ போடுவியா?", ate: "பாட்டி சாப்பிட்டாங்களான்னு பார்த்தியா?" },
  te: { ask: "అమ్మమ్మా, ఇంకొంచెం అన్నం కావాలా?", askEnd: "మందులు వేసుకున్నావా, అమ్మమ్మా?", about: "అమ్మమ్మ మందులు ఎవరు తెచ్చారు?", other: "రియా, నువ్వు టీ పెడతావా?", ate: "అమ్మమ్మ అన్నం తిన్నదా?" },
  en: { ask: "Grandma, would you like some more rice?", askEnd: "Did you take your medicine, Grandma?", about: "Who bought Grandma's medicine?", other: "Riya, will you make some tea?", ate: "Has Grandma eaten?" },
};

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function patiently(work) {
  for (let tries = 0; ; tries++) {
    try {
      return await work();
    } catch (e) {
      if (tries >= 5 || / 4(00|02|22)/.test(e.message)) throw e;
      await wait(8_000 + tries * 4_000);
    }
  }
}
const busy = new Set();
/** At most eight requests at once, so a run stays inside the account's limits. */
async function limited(work) {
  while (busy.size >= 8) await Promise.race(busy);
  const job = patiently(work).finally(() => busy.delete(job));
  busy.add(job);
  return job;
}
async function kept(file, make) {
  if (!fs.existsSync(file)) fs.writeFileSync(file, await make());
  return fs.readFileSync(file);
}

async function voice(lang, text, speaker, file) {
  const wav = await kept(file, () => limited(async () => {
    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: { "api-subscription-key": apiKey, "content-type": "application/json" },
      body: JSON.stringify({ text, language_code: codeOf(lang), speaker, model: "bulbul:v4-flash", speech_sample_rate: RATE, temperature: 0.7 }),
    });
    if (!res.ok) throw new Error(`speech ${res.status} ${(await res.text()).slice(0, 200)}`);
    return Buffer.from((await res.json()).audios[0], "base64");
  }));
  const from = wav.indexOf("data") + 8;
  return Float32Array.from({ length: (wav.length - from) >> 1 }, (_, k) => wav.readInt16LE(from + k * 2) / 32768);
}

/** The lines one after another, over a steady fan 14 dB quieter. */
function table(parts) {
  const gap = Math.round(0.25 * RATE);
  const mix = new Float32Array(parts.reduce((n, p) => n + p.length + gap, RATE));
  let at = RATE >> 1;
  for (const p of parts) {
    mix.set(p, at);
    at += p.length + gap;
  }
  const loud = Math.sqrt(mix.reduce((s, v) => s + v * v, 0) / mix.length);
  let seed = 7;
  let low = 0;
  const fan = mix.map(() => {
    seed = (seed * 16807) % 2147483647;
    low = 0.9 * low + 0.1 * ((seed / 2147483647) * 2 - 1);
    return low;
  });
  const hum = loud / Math.sqrt(fan.reduce((s, v) => s + v * v, 0) / fan.length) / 10 ** (14 / 20);
  return Int16Array.from(mix, (v, i) => Math.max(-1, Math.min(1, v + fan[i] * hum)) * 26_000);
}

async function scene(lang, [talk, key, asked]) {
  const id = `${WORK}/${lang}-${talk}`;
  const lines = JSON.parse(await kept(`${id}.json`, async () =>
    JSON.stringify(await Promise.all(TALK[talk].map((t) => limited(() => translate(t, { apiKey, from: "en", to: lang, signal })))))));
  lines.splice(3, 0, KEY[lang][key]);
  const voices = LANGUAGES[lang].voices;
  const pcm = table(await Promise.all(lines.map((t, i) => voice(lang, t, voices[i % 2], `${id}-${i === 3 ? key : i}.wav`))));
  const cutter = new Cutter();
  const pieces = [];
  for (let at = 0; at < pcm.length; at += 1600) {
    const cut = cutter.push(pcm.slice(at, at + 1600));
    if (cut) pieces.push({ cut, end: (at + 1600) / RATE });
  }
  const last = cutter.flush();
  if (last) pieces.push({ cut: last, end: pcm.length / RATE });
  const heard = await Promise.all(pieces.map(async ({ cut, end }) => ({
    text: await limited(() => transcribe(new Blob([cut]), { apiKey, names: ["Riya"], lang, signal })),
    start: end - cut.length / RATE, end,
  })));
  const from = Date.now();
  const answer = await limited(() => catchUp(heard, { apiKey, elder: LANGUAGES[lang].elder, names: ["Riya"], speaks: lang, reads: lang, signal }));
  const ms = Date.now() - from;
  const english = answer.clear && lang !== "en" ? await limited(() => translate(answer.topic, { apiKey, from: lang, to: "en", signal })) : answer.topic;
  const right = !!answer.question === asked;
  return { lang, talk, key, asked, right, said: KEY[lang][key], heard: heard.map((h) => h.text), answer, english, ms };
}

const langs = process.argv.slice(2).length ? process.argv.slice(2) : LANGS.filter((l) => KEY[l]);
const results = (await Promise.all(langs.flatMap((lang) => SCENES.map((s) => scene(lang, s).catch((e) => ({ lang, talk: s[0], error: e.message })))))).flat();
for (const r of results) {
  if (r.error) { console.log(`${r.lang} ${r.talk} ERROR ${r.error}`); continue; }
  console.log(`${r.lang} ${r.talk} ${r.right ? "ok " : "BAD"} | ${r.answer.clear ? r.answer.topic : "(could not hear)"} | ${r.english} | asked: ${r.answer.question?.heard ?? "-"}${r.right ? "" : ` | said: ${r.said} | heard: ${r.heard.join(" // ")} | dropped: ${r.answer.dropped}`}`);
}
const ok = results.filter((r) => !r.error);
console.log(`questions found ${ok.filter((r) => r.asked && r.answer.question).length}/${ok.filter((r) => r.asked).length}, invented ${ok.filter((r) => !r.asked && r.answer.question).length}/${ok.filter((r) => !r.asked).length}, errors ${results.length - ok.length}`);
fs.writeFileSync(`${WORK}/results.json`, JSON.stringify(results, null, 1));
