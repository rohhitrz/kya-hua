/** The languages a family can speak and an elder can read: every one that Saaras hears and Bulbul speaks. */
export type Lang = "hi" | "bn" | "gu" | "kn" | "ml" | "mr" | "od" | "pa" | "ta" | "te" | "en";

type Language = {
  name: string;
  own: string;
  script: string;
  /** Filled in as what the family calls her, until they type their own. */
  elder: string;
  /** Bulbul voices for her replies: a woman's and a man's. */
  voices: [string, string];
  /** Examples for Sarvam 105B, in this language. */
  asks: string;
  about: string;
  me: string;
  toBrother: string;
  topic: string;
  /** People the topic must not guess at. */
  people: string;
};

export const LANGUAGES: Record<Lang, Language> = {
  hi: {
    name: "Hindi", own: "हिन्दी", script: "Devanagari", elder: "Dadi", voices: ["roopa_hi_companion", "shubh_hi_customer"],
    asks: "दादी, चाय पियोगी?", about: "दादी की चाय बनी क्या?", me: `"मैं", "मैंने" and "मुझे"`, toBrother: `"भैया, मैंने..." was said to भैया`,
    topic: "नई साइकिल की बात हो रही है।", people: `"बच्चे", "भैया" or "परिवार"`,
  },
  bn: {
    name: "Bengali", own: "বাংলা", script: "Bengali script", elder: "ঠাকুমা", voices: ["roopa_bn_conversational", "arnab_bn_conversation"],
    asks: "ঠাকুমা, চা খাবে?", about: "ঠাকুমার চা হয়েছে?", me: `"আমি" and "আমাকে"`, toBrother: `"দাদা, আমি..." was said to দাদা`,
    topic: "নতুন সাইকেলের কথা হচ্ছে।", people: `"বাচ্চারা", "দাদা" or "পরিবার"`,
  },
  gu: {
    name: "Gujarati", own: "ગુજરાતી", script: "Gujarati script", elder: "દાદી", voices: ["pooja_gu_conversational", "bhavik_gu_conversation"],
    asks: "દાદી, ચા પીશો?", about: "દાદીની ચા બની ગઈ?", me: `"હું", "મેં" and "મને"`, toBrother: `"ભાઈ, મેં..." was said to ભાઈ`,
    topic: "નવી સાઇકલની વાત ચાલે છે.", people: `"બાળકો", "ભાઈ" or "પરિવાર"`,
  },
  kn: {
    name: "Kannada", own: "ಕನ್ನಡ", script: "Kannada script", elder: "ಅಜ್ಜಿ", voices: ["chaitra_kn_conversation", "chetan_kn_conversation"],
    asks: "ಅಜ್ಜಿ, ಟೀ ಕುಡಿತೀರಾ?", about: "ಅಜ್ಜಿಯ ಟೀ ಆಯ್ತಾ?", me: `"ನಾನು" and "ನನಗೆ"`, toBrother: `"ಅಣ್ಣ, ನಾನು..." was said to ಅಣ್ಣ`,
    topic: "ಹೊಸ ಸೈಕಲ್ ಬಗ್ಗೆ ಮಾತಾಡ್ತಿದ್ದಾರೆ.", people: `"ಮಕ್ಕಳು", "ಅಣ್ಣ" or "ಮನೆಯವರು"`,
  },
  ml: {
    name: "Malayalam", own: "മലയാളം", script: "Malayalam script", elder: "അമ്മൂമ്മ", voices: ["nimisha_ml_companion", "midhun_ml_companion"],
    asks: "അമ്മൂമ്മേ, ചായ വേണോ?", about: "അമ്മൂമ്മയുടെ ചായ ആയോ?", me: `"ഞാൻ" and "എനിക്ക്"`, toBrother: `"ചേട്ടാ, ഞാൻ..." was said to ചേട്ടൻ`,
    topic: "പുതിയ സൈക്കിളിനെക്കുറിച്ചാണ് സംസാരം.", people: `"കുട്ടികൾ", "ചേട്ടൻ" or "കുടുംബം"`,
  },
  mr: {
    name: "Marathi", own: "मराठी", script: "Devanagari", elder: "आजी", voices: ["ishita_mr_conversational", "nilesh_mr_conversation"],
    asks: "आजी, चहा घेणार का?", about: "आजीचा चहा झाला का?", me: `"मी" and "मला"`, toBrother: `"दादा, मी..." was said to दादा`,
    topic: "नवीन सायकलबद्दल बोलणं चाललं आहे.", people: `"मुलं", "दादा" or "कुटुंब"`,
  },
  od: {
    name: "Odia", own: "ଓଡ଼ିଆ", script: "Odia script", elder: "ଜେଜେମା", voices: ["rashmita_or_companion", "niranjan_or_companion"],
    asks: "ଜେଜେମା, ଚା ପିଇବ କି?", about: "ଜେଜେମାଙ୍କ ଚା ହେଲା କି?", me: `"ମୁଁ" and "ମୋତେ"`, toBrother: `"ଭାଇ, ମୁଁ..." was said to ଭାଇ`,
    topic: "ନୂଆ ସାଇକେଲ ବିଷୟରେ କଥା ହେଉଛି।", people: `"ପିଲାମାନେ", "ଭାଇ" or "ପରିବାର"`,
  },
  pa: {
    name: "Punjabi", own: "ਪੰਜਾਬੀ", script: "Gurmukhi", elder: "ਦਾਦੀ", voices: ["simran_en_customer", "anand_pa_conversation"],
    asks: "ਦਾਦੀ, ਚਾਹ ਪੀਓਗੇ?", about: "ਦਾਦੀ ਦੀ ਚਾਹ ਬਣ ਗਈ?", me: `"ਮੈਂ" and "ਮੈਨੂੰ"`, toBrother: `"ਵੀਰੇ, ਮੈਂ..." was said to ਵੀਰਾ`,
    topic: "ਨਵੇਂ ਸਾਈਕਲ ਦੀ ਗੱਲ ਹੋ ਰਹੀ ਹੈ।", people: `"ਬੱਚੇ", "ਵੀਰਾ" or "ਪਰਿਵਾਰ"`,
  },
  ta: {
    name: "Tamil", own: "தமிழ்", script: "Tamil script", elder: "பாட்டி", voices: ["nila_ta_customer", "arun_ta_customer"],
    asks: "பாட்டி, டீ குடிக்கிறீங்களா?", about: "பாட்டியோட டீ ரெடியா?", me: `"நான்" and "எனக்கு"`, toBrother: `"அண்ணா, நான்..." was said to அண்ணா`,
    topic: "புது சைக்கிள் பத்தி பேசிட்டு இருக்காங்க.", people: `"குழந்தைகள்", "அண்ணன்" or "குடும்பம்"`,
  },
  te: {
    name: "Telugu", own: "తెలుగు", script: "Telugu script", elder: "అమ్మమ్మ", voices: ["sravani_te_companion", "charan_te_companion"],
    asks: "అమ్మమ్మా, టీ తాగుతావా?", about: "అమ్మమ్మ టీ అయ్యిందా?", me: `"నేను" and "నాకు"`, toBrother: `"అన్నయ్యా, నేను..." was said to అన్నయ్య`,
    topic: "కొత్త సైకిల్ గురించి మాట్లాడుకుంటున్నారు.", people: `"పిల్లలు", "అన్నయ్య" or "కుటుంబం"`,
  },
  en: {
    name: "English", own: "English", script: "English letters", elder: "Grandma", voices: ["sanchita_en_companion", "dev_en_conversational"],
    asks: "Grandma, will you have tea?", about: "Is Grandma's tea ready?", me: `"I" and "me"`, toBrother: `"Brother, I..." was said to Brother`,
    topic: "They are talking about a new bicycle.", people: `"the children", "Brother" or "the family"`,
  },
};

export const LANGS = Object.keys(LANGUAGES) as Lang[];
/** Hindi, unless the request names a language we have. */
export const toLang = (v: unknown): Lang => (LANGS.includes(v as Lang) ? (v as Lang) : "hi");
/** Odia is od-IN on every Sarvam API used here. */
export const codeOf = (lang: Lang) => `${lang}-IN`;
/** For the page: browsers know Odia as "or". */
export const htmlLang = (lang: Lang) => (lang === "od" ? "or" : lang);
