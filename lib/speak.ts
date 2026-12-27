import { codeOf, LANGUAGES, type Lang } from "./languages.ts";

const MEN = [
  "dada", "dadu", "dadoo", "nana", "nanu", "nanoo", "papa", "baba", "babu", "pita", "bapu", "abba", "abbu", "appa", "ajoba",
  "tau", "chacha", "kaka", "दादा", "दादू", "नाना", "नानू", "पापा", "बाबा", "बाबू", "पिता", "बापू", "अब्बा", "अब्बू", "अप्पा",
  "आजोबा", "ताऊ", "चाचा", "काका",
  "thatha", "tata", "tatayya", "thathayya", "ajja", "appooppan", "muthachan", "jejebapa", "grandpa", "dad",
  "দাদু", "নানা", "নানু", "বাবা", "ঠাকুরদা", "দাদাভাই", "દાદા", "નાના", "બાપુજી", "પપ્પા", "ಅಜ್ಜ", "ತಾತ", "ಅಪ್ಪ",
  "അപ്പൂപ്പൻ", "മുത്തച്ഛൻ", "മുത്തശ്ശൻ", "അച്ഛൻ", "ଜେଜେବାପା", "ଜେଜେ", "ଅଜା", "ਦਾਦਾ", "ਨਾਨਾ", "ਬਾਊਜੀ", "ਪਾਪਾ",
  "தாத்தா", "அப்பா", "తాత", "తాతయ్య", "నాన్న",
];

/** Also true for "Dada ji", "dadaji" and "Ramesh Dada". */
const isMan = (name: string) =>
  name.normalize("NFC").toLowerCase().split(/[\s.-]+/).some((w) => MEN.includes(w) || MEN.includes(w.replace(/(ji|jee|जी|ਜੀ|જી)$/, "")));

/** Her words -> speech, with Bulbul. https://docs.sarvam.ai/api-reference/text-to-speech/convert */
export async function speak(text: string, o: { apiKey: string; called: string[]; lang?: Lang; signal: AbortSignal }) {
  const lang = o.lang ?? "hi";
  const [woman, man] = LANGUAGES[lang].voices;
  const base = process.env.SARVAM_BASE_URL ?? "https://api.sarvam.ai";
  const res = await fetch(`${base}/text-to-speech`, {
    method: "POST",
    headers: { "api-subscription-key": o.apiKey, "content-type": "application/json" },
    signal: AbortSignal.any([o.signal, AbortSignal.timeout(15_000)]),
    body: JSON.stringify({
      text,
      language_code: codeOf(lang),
      model: "bulbul:v4-flash",
      speaker: o.called.some(isMan) ? man : woman,
      loudness: 1.5, // it has to be heard over a dinner table
      temperature: 0.3,
      speech_sample_rate: 24000,
    }),
  });
  if (!res.ok) {
    if (res.status === 402) throw new Error("Your Sarvam credits have run out.");
    if (res.status === 429) throw new Error("Sarvam's rate limit was reached. Wait a minute and try again.");
    throw new Error(`Sarvam text-to-speech error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const audio = (await res.json())?.audios?.[0];
  if (typeof audio !== "string") throw new Error("Sarvam returned no audio.");
  return Buffer.from(audio, "base64");
}
