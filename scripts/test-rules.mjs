// Checks the rules around the model: who a question was asked to, joining pieces, translation, names and the family code.
// Free and offline: Sarvam's answers are written by hand here.
//   node scripts/test-rules.mjs
import { catchUp, checked, dropStrayNames, inHerLanguage, joinCall, joinPieces } from "../lib/catchUp.ts";
import { allowed, unlock } from "../lib/guard.ts";
import { ELDERS, MEN, unknownNames } from "../lib/names.ts";
import { speak } from "../lib/speak.ts";

let bad = 0;
const is = (what, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${what}${ok ? "" : ` | got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
};
const signal = new AbortController().signal;
const o = { apiKey: "none", signal };

/** The model says every line was asked to the elder. What do the rules let through? */
const asks = (lines, called, others = [], answered = null) =>
  checked({ questions: lines.map((_, i) => ({ line: i + 1, asked_to: "elder" })) }, lines, called, others, answered).question?.heard ?? null;
const said = (text, called, others) => asks(joinCall(text, called, others), called, others);

/** Stands in for Sarvam: "answer" gives the reply to each request. */
async function withSarvam(answer, work) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => answer(String(url), JSON.parse(init.body));
  try { return await work(); } finally { globalThis.fetch = real; }
}

// A name that was only noise
const u = (text, start, end) => ({ text, start, end });
const noisy = [u("बिल बहुत आया है।", 0, 12), u("अम्मा।", 10, 24), u("चाय बनाओगी?", 22, 34)];
const chat = (questions) => () => Response.json({ choices: [{ message: { content: JSON.stringify({ questions, clear: true, topic: "बिल की बात हो रही है।", quote_line: 1 }) } }] });
is("noise heard as her name invents no question", (await withSarvam(chat([1, 2, 3].map((line) => ({ line, asked_to: "elder" }))), () =>
  catchUp(noisy, { ...o, elder: "Amma", names: [] }))).question, null);
is("a short call before the question is kept", dropStrayNames([u("दादी!", 0, 2), u("चाय पियोगी?", 2.5, 8)], ["Dadi"]).length, 2);
is("a call the next piece repeats still counts", asks(["दादी, चाय पियोगी?"], ["Dadi"]), "दादी, चाय पियोगी?");

// Called, or talked about
for (const [line, called, want] of [
  ["Grandma, is the soup too hot?", "Grandma", true], ["Grandma, was it cold?", "Grandma", true], ["Grandma, has Papa called?", "Grandma", true],
  ["दादी, तो आप कल चलेंगी?", "Dadi", true], ["दादी जी, तो आप कल चलेंगी?", "Dadi", true], ["Grandma, are you cold?", "Grandma", true],
  ["Is Grandma's tea ready?", "Grandma", false], ["Grandma’s tea is ready?", "Grandma", false], ["Grandma is coming?", "Grandma", false],
  ["दादी की दवाई कहाँ है?", "Dadi", false], ["दादी, की दवाई कहाँ है?", "Dadi", false], ["दादी तो सो गईं?", "Dadi", false],
  ["అమ్మమ్మ గారు, టీ తాగుతారా?", "అమ్మమ్మ", true], ["అమ్మమ్మ గారూ, టీ తాగుతారా?", "అమ్మమ్మ", true], ["అమ్మమ్మ గారు టీ తాగారా?", "అమ్మమ్మ", false], ["అమ్మమ్మా, టీ తాగుతావా?", "అమ్మమ్మ", true],
  ["അച്ഛമ്മേ, ചായ വേണോ?", "Achamma", true], ["അമ്മച്ചീ, ചായ വേണോ?", "Ammachi", true], ["అవ్వా, టీ తాగుతావా?", "Avva", true], ["ಅವ್ವಾ, ಟೀ ಬೇಕಾ?", "Avva", true],
  ["నానీ, టీ తాగుతావా?", "Nani", true], ["நானி, டீ வேணுமா?", "Nani", true], ["അച്ഛമ്മ, ചായ വേണോ?", "Achamma", true],
  // "you" with no pause after her name
  ["Grandma do you want tea?", "Grandma", true], ["Ok Grandma are you cold?", "Grandma", true], ["ಅಜ್ಜಿ ನಿಮಗೆ ಟೀ ಬೇಕಾ?", "ಅಜ್ಜಿ", true],
  ["आजी तुला चहा हवा का?", "आजी", true], ["आजी तू जेवलीस का?", "आजी", true], ["ঠাকুমা তোমাকে ভাত দেব?", "ঠাকুমা", true], ["ঠাকুমা তুমি খেয়েছ?", "ঠাকুমা", true],
  ["பாட்டி உங்களுக்கு டீ வேணுமா?", "பாட்டி", true], ["అమ్మమ్మ మీకు టీ కావాలా?", "అమ్మమ్మ", true], ["അമ്മൂമ്മ നിങ്ങൾക്ക് ചായ വേണോ?", "അമ്മൂമ്മ", true], ["ଜେଜେମା ଆପଣଙ୍କୁ ଭାତ ଦେବି କି?", "ଜେଜେମା", true],
  ["Grandma told you?", "Grandma", false], ["Has Grandma told you?", "Grandma", false], ["Did Grandma give you the medicine?", "Grandma", false],
  ["Tell Grandma you are coming?", "Grandma", false], ["ಅಜ್ಜಿ ನಿಮಗೆ ಹೇಳಿದ್ರಾ?", "ಅಜ್ಜಿ", false], ["ಅಜ್ಜಿ ನಿಮಗೆ ಟೀ ಬೇಕಾ ಅಂತ ಕೇಳಿದ್ರಾ?", "ಅಜ್ಜಿ", false],
  ["आजी तुला काय म्हणाली?", "आजी", false], ["ঠাকুমা তোমাকে ডেকেছে?", "ঠাকুমা", false], ["பாட்டி உங்களுக்கு என்ன கொடுத்தாங்க?", "பாட்டி", false], ["అమ్మమ్మ మీకు చెప్పిందా?", "అమ్మమ్మ", false],
  // about her
  ["Has Grandma eaten?", "Grandma", false], ["दादी की चाय बनी क्या?", "Dadi", false], ["பாட்டியோட டீ ரெடியா?", "பாட்டி", false],
]) is(`${line} (${called})`, asks([line], [called]) !== null, want);

// Her name, a pause, then the question
is("a choice of drinks is hers", said(["दादी।", "चाय, कॉफ़ी या दूध?"], ["Dadi"]), "दादी, चाय, कॉफ़ी या दूध?");
is("in English too", said(["Grandma.", "Tea, coffee or milk?"], ["Grandma"]), "Grandma, Tea, coffee or milk?");
is("a choice put to Riya is not joined to her name", joinCall(["दादी।", "रिया, चाय या कॉफ़ी?"], ["Dadi"]), ["दादी।", "रिया, चाय या कॉफ़ी?"]);
is("মা is not the start of মাছ", said(["মা।", "মাছ খাবে?"], ["Maa"]), "মা, মাছ খাবে?");
is("a call heard twice is written once", joinCall(["दादी।", "दादी, चाय पियोगी?"], ["Dadi"]), ["दादी, चाय पियोगी?"]);

is("Riya is someone else, though nobody typed her name", said(["दादी, सुनो।", "रिया, चाय बनाओगी?"], ["Dadi"]), "दादी, सुनो।");

// Joining pieces
is("her name is not merged away", joinPieces(["पापा को दो", "दादी, दो रोटी दूँ?"], ["Dadi"]), "पापा को दो\nदादी, दो रोटी दूँ?");
is("no merge across a gap", joinPieces(["कल मेले में", "मेले में जाएँगे"], ["Dadi"], [], [true, false]), "कल मेले में\nमेले में जाएँगे");
is("her name before the repeated word is kept", joinPieces(["खाना बन गया है", "दादी, है भूख आपको?"], ["Dadi"]).includes("दादी"), true);
is("her name lost by the next piece is kept", joinPieces(["चलो अब खाना खाते हैं दादी,", "खाते हैं चाय पियोगी?"], ["Dadi"]).includes("दादी"), true);
is("an ordinary repeat is written once", joinPieces(["कल हम मेले में जाएँगे", "मेले में जाएँगे और झूला झूलेंगे"], ["Dadi"]), "कल हम मेले में जाएँगे और झूला झूलेंगे");

// Answered questions
const two = ["दादी, आप चाय पियोगी?", "दादी, आप कॉफ़ी पियोगी?"];
is("answering one leaves a similar one", asks(two, ["Dadi"], [], { heard: two[0], lines: 2 }), two[1]);
is("answering the last settles both", asks(two, ["Dadi"], [], { heard: two[1], lines: 2 }), null);
is("a cut-off question is settled when heard whole", asks(["दादी, चाय पियोगी?"], ["Dadi"], [], { heard: "दादी, चाय पियो", lines: 1 }), null);
is("the same words after her reply are new", asks([two[0], two[0]], ["Dadi"], [], { heard: two[0], lines: 1 }), two[0]);

// The same, with times, through the whole step: what is on her screen after she has replied at 40 s?
const DAL = "दादी, आपको और दाल चाहिए क्या?";
const RICE = "दादी, आपको और चावल चाहिए क्या?";
const talk = "बिल बहुत आया है।";
const shown = async (heard, answered) => (await withSarvam(chat([1, 2, 3, 4, 5, 6].map((line) => ({ line, asked_to: "elder" }))), () =>
  catchUp(heard, { ...o, elder: "Dadi", names: [], answered }))).question?.heard ?? null;
is("a reply settles the question she was shown", await shown([u(talk, 0, 10), u(DAL, 8, 18)], { heard: DAL, said: 18, at: 40 }), null);
is("one like it, later in the same piece, is still open", await shown([u(talk, 0, 10), u(`${DAL} ${RICE}`, 8, 24)], { heard: DAL, said: 17, at: 40 }), RICE);
is("one like it is still open when the first is forgotten", await shown([u(RICE, 28, 38)], { heard: DAL, said: 5, at: 40 }), RICE);
is("spelled another way, it stays settled", await shown([u("दादी, चाय पीओगी?", 8, 18)], { heard: "दादी, चाय पियोगी?", said: 18, at: 40 }), null);
is("heard quite differently, it stays settled", await shown([u("दादी, छाया दियोगी?", 8, 18)], { heard: "दादी, चाय पियोगी?", said: 18, at: 40 }), null);
is("asked again after her reply, it is new", await shown([u(DAL, 8, 18), u(DAL, 41, 50)], { heard: DAL, said: 18, at: 40 }), DAL);
is("the time of the question is given", (await withSarvam(chat([{ line: 2, asked_to: "elder" }]), () => catchUp([u(talk, 0, 10), u(DAL, 8, 18)], { ...o, elder: "Dadi", names: [] }))).askedAt, 18);

// Names at setup
is("names with no known spelling are pointed out", [unknownNames("Nani, Amma", "te"), unknownNames("Achamma", "ta"), unknownNames("பாட்டி, Zuzu", "ta"), unknownNames("Dadi ji, Amma", "hi"), unknownNames("Zuzu", "en")], [[], ["Achamma"], ["Zuzu"], [], []]);

// Translation
const answer = { clear: true, topic: "विषय", quote: "q", question: { heard: "सवाल" }, dropped: [] };
const failing = (words) => (_, body) => {
  const text = body.input ?? body.messages.at(-1).content;
  if (words.includes(text)) return new Response("", { status: 500 });
  return Response.json({ translated_text: `ta:${text}`, choices: [{ message: { content: `ta:${text}` } }] });
};
const read = (words) => withSarvam(failing(words), () => inHerLanguage(answer, { ...o, from: "hi", to: "ta" }).then((a) => [a.topic, a.question.read ?? null], () => "failed"));
is("the first topic is kept beside a translation", (await withSarvam(failing([]), () => inHerLanguage(answer, { ...o, from: "hi", to: "ta" }))).topicSaid, "विषय");
is("both translated", await read([]), ["ta:विषय", "ta:सवाल"]);
is("topic translation fails, question stays", await read(["विषय"]), ["विषय", "ta:सवाल"]);
is("question translation fails, topic stays", await read(["सवाल"]), ["ta:विषय", null]);
is("both fail: she is told", await read(["विषय", "सवाल"]), "failed");

// A man's voice for a man
const voiceOf = (name) => withSarvam((_, body) => Response.json({ audios: ["", body.speaker].map(btoa).slice(1) }), async () => String(await speak("x", { ...o, called: [name] })));
const wrong = [];
for (const [key, forms] of Object.entries(ELDERS))
  for (const name of [key, ...forms]) if (name !== "ଜେଜେ" && (await voiceOf(name) === "shubh_hi_customer") !== MEN.includes(key)) wrong.push(name);
is("every name for an elder gets the right voice", wrong, []);

// The family code
process.env.FAMILY_CODE = "test-only-code";
const knock = (ip, code) => unlock(new Request("https://x.test/api/unlock", { method: "POST", headers: { "x-forwarded-for": ip } }), code).status;
for (let i = 0; i < 10; i++) knock("203.0.113.9", "wrong");
is("a guesser is stopped", knock("203.0.113.9", "wrong"), 429);
is("the family still gets in", knock("198.51.100.7", "test-only-code"), 200);
is("no pass, no entry", allowed(new Headers()), false);

console.log(bad ? `${bad} BAD` : "all ok");
process.exit(bad ? 1 : 0);
