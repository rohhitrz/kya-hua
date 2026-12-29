import type { Lang } from "./languages.ts";

/**
 * How families call people, in every language the app hears. One list for all of them is safe: nearly every language
 * has its own script. Hindi and Marathi share one, so words that mean different things in the two are left out.
 */
const list = (s: string) => s.normalize("NFC").split(/\s+/).filter(Boolean);

/** People type these in English letters; Saaras writes them in the script of the language. */
export const ELDERS: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    dadi: "दादी দাদি દાદી ਦਾਦੀ ದಾದಿ ଦାଦୀ", nani: "नानी নানি નાની ਨਾਨੀ ನಾನಿ ନାନୀ நானி நானீ నాని నానీ നാനി",
    dada: "दादा দাদা દાદા ਦਾਦਾ", nana: "नाना নানা નાના ਨਾਨਾ",
    amma: "अम्मा আম্মা ಅಮ್ಮ ಅಮ್ಮಾ അമ്മ അമ്മേ அம்மா అమ్మ అమ్మా ଆମ୍ମା અમ્મા ਅੰਮਾ", maa: "माँ मां মা મા ਮਾਂ ମା", ma: "माँ मां মা મા ਮਾਂ ମା",
    mummy: "मम्मी মাম্মি મમ્મી ਮੰਮੀ", papa: "पापा পাপা પપ્પા ਪਾਪਾ", baba: "बाबा বাবা", babuji: "बाबूजी", bauji: "बाऊजी ਬਾਊਜੀ",
    dadu: "दादू দাদু", nanu: "नानू নানু નાનુ ਨਾਨੂ",
    aaji: "आजी", aji: "आजी", ajoba: "आजोबा", aai: "आई ଆଈ",
    thakuma: "ठाकुमा ঠাকুমা", thamma: "ঠাম্মা", dida: "দিদা", dadabhai: "দাদাভাই",
    ba: "બા", dadima: "दादीमा દાદીમા", bapuji: "બાપુજી", biji: "ਬੀਜੀ ਬੀਬੀ", beeji: "ਬੀਜੀ", bebe: "ਬੇਬੇ",
    achamma: "അച്ഛമ്മ അച്ഛമ്മേ", ammachi: "അമ്മച്ചി അമ്മച്ചീ", avva: "ಅವ್ವ ಅವ್ವಾ అవ్వ అవ్వా",
    ajji: "ಅಜ್ಜಿ ಅಜ್ಜೀ", ajja: "ಅಜ್ಜ ಅಜ್ಜಾ", thatha: "ತಾತ ತಾತಾ தாத்தா తాత తాతా తాతయ్య తాతయ్యా", tata: "ತಾತ ತಾತಾ తాత తాతా",
    ammamma: "ಅಮ್ಮಮ್ಮ അമ്മമ്മ അമ്മമ്മേ అమ్మమ్మ అమ్మమ్మా", ammumma: "അമ്മൂമ്മ അമ്മൂമ്മേ", ammoomma: "അമ്മൂമ്മ അമ്മൂമ്മേ",
    muthassi: "മുത്തശ്ശി മുത്തശ്ശീ", muthashi: "മുത്തശ്ശി മുത്തശ്ശീ", muthachan: "മുത്തച്ഛൻ മുത്തച്ഛാ", appooppan: "അപ്പൂപ്പൻ അപ്പൂപ്പാ",
    paati: "பாட்டி பாட்டீ", patti: "பாட்டி பாட்டீ", aachi: "ஆச்சி", appa: "ಅಪ್ಪ ಅಪ್ಪಾ அப்பா",
    nanamma: "నానమ్మ నానమ్మా నాన్నమ్మ నాన్నమ్మా నాయనమ్మ నాయనమ్మా", tatayya: "తాతయ్య తాతయ్యా", thathayya: "తాతయ్య తాతయ్యా",
    jejema: "ଜେଜେମା ଜେଜେମାଆ ଜେଜେ", jejebapa: "ଜେଜେବାପା", jeje: "ଜେଜେ",
    grandma: "", granny: "", grandpa: "", mom: "", dad: "",
  }).map(([typed, written]) => [typed, list(written)]),
);

/** The rows above that name a man, so his replies get a man's voice. */
export const MEN = list(`
  dada nana papa baba babuji bauji dadu nanu ajoba dadabhai bapuji ajja thatha tata muthachan appooppan appa tatayya thathayya
  jejebapa jeje grandpa dad`);

/** Forms used only to call someone, never to talk about them. */
export const CALLING = new Set(list(`
  ಅಜ್ಜೀ ಅಜ್ಜಾ ತಾತಾ ಅಮ್ಮಾ ಅಪ್ಪಾ  അമ്മേ അമ്മമ്മേ അമ്മൂമ്മേ മുത്തശ്ശീ മുത്തച്ഛാ അപ്പൂപ്പാ അച്ഛമ്മേ അമ്മച്ചീ
  ಅವ್ವಾ  అవ్వా
  பாட்டீ  అమ్మా అమ్మమ్మా నానమ్మా నాన్నమ్మా నాయనమ్మా తాతా తాతయ్యా`));

/** "Dada ji", "dadaji". */
export const HONOURS = list("जी ji ਜੀ જી గారు గారూ");

/** "दादी की दवाई" talks about her; "दादी, दवाई ली?" talks to her. */
export const ABOUT = new Set(list(`
  का की के को ने से में पर तो भी वाला वाली वाले साठी कडे
  ਦਾ ਦੀ ਦੇ ਦੀਆਂ ਨੂੰ ਨੇ ਤੋਂ ਵਿੱਚ ਲਈ ਵੀ ਨਾਲ  માટે પાસે સાથે  জন্য কাছে সঙ্গে সাথে
  ಗೋಸ್ಕರ ಹತ್ರ ಜೊತೆ  കൂടെ  கிட்ட கூட  కోసం దగ్గర తో కి కు ని యొక్క  ପାଇଁ ପାଖରେ ସହ
  s is was has said`));

/** Those that can also begin what is said to her, after a pause: "Grandma, is it hot?". */
export const ALSO_STARTS = new Set(list("is was has तो पर"));

/**
 * "Grandma do you want tea?" calls her without a pause, but "Grandma told you?" does not. In English, only these may stand
 * between her name and "you".
 */
export const BEFORE_YOU = new Set(list("do did are were will would can could have should shall may what when where why how don t won aren"));
export const HEY = new Set(list("hey oh ok okay so well"));
/** "ಅಜ್ಜಿ ನೀವು ..." is said to her. */
export const YOU_DO = new Set(list(`
  तू तुम्ही  আপনি তুমি তুই  ತಾವು ನೀವು ನೀನು  നിങ്ങൾ നീ  ଆପଣ ତୁମେ ତୁ  நீங்க நீங்கள் நீ  మీరు నువ్వు నీవు`));
/** "ಅಜ್ಜಿ ನಿಮಗೆ ..." can also be "did Grandma ... you?", so the question must end in wanting or offering: "ಬೇಕಾ?". */
export const WANTS = new Set(list(`
  हवा हवी हवं हवे हवंय हवाय पाहिजे देऊ आणू वाढू  চাই লাগবে দেব দেবো দিই আনব আনবো  ಬೇಕಾ ಬೇಕು ಬೇಡ್ವಾ ಕೊಡ್ಲಾ ಕೊಡಲಾ ಹಾಕ್ಲಾ
  വേണോ വേണ്ടേ തരട്ടെ  ଦରକାର ଦେବି ଆଣିବି  வேணுமா வேண்டுமா தரட்டுமா  కావాలా ఇవ్వనా తేనా పెట్టనా`));
export const ASKING = new Set(list("का ना কি তো କି అండి"));
/** "Grandma asked if you want tea": her words, reported to someone else. */
export const REPORTED = /^(ಅಂತ|ಎಂದು|என்று|అని|എന്ന്|म्हणाल|म्हणे|म्हणत|विचार|জিজ্ঞ|জিজ্ঞেস|বলেছ|বলল|বলছ|ପଚାର|କହିଲ|କହୁ)|ன்னு$/u;

/** The same, in languages that join the ending to the name: "ঠাকুমার", "பாட்டிக்கு". */
export const ABOUT_ENDINGS = new Set(list(`
  ला ची चा चे च्या ने नी शी नं ंना ंचा ंची ंचे
  র কে রও কেও তে  ની નો નું ના નાં ને એ થી માં
  ಗೆ ಯ ಯನ್ನ ಯನ್ನು ಯವರ ಯವರಿಗೆ ಗೂ ಯಿಂದ ನ ನಿಗೆ  യുടെ ക്ക് യെ യോട് യ്ക്ക് ടെ
  க்கு யோட யின் யை கிட்ட யிடம் வோட வுக்கு வை யும் யுடைய  కి కు ని తో ది వి గారి గారికి కోసం
  ଙ୍କ ଙ୍କୁ ଙ୍କର ଙ୍କୁ ର କୁ ଙ୍କଠୁ`));

export const YOU = list(`
  आप आपको आपका आपकी आपके आपसे आपने तुम तुमको तुम्हें तुम्हारा तुम्हारी तू तुझे  तुम्ही तुम्हाला तुला तुमचा तुमची
  আপনি আপনার আপনাকে তুমি তোমার তোমাকে তুই তোর  તમે તમને તમારું તમારી તું તને  ತಾವು ನೀವು ನಿಮಗೆ ನಿಮ್ಮ ನೀನು ನಿನಗೆ
  നിങ്ങൾ നിങ്ങൾക്ക് നീ നിനക്ക്  ଆପଣ ଆପଣଙ୍କୁ ଆପଣଙ୍କର ତୁମେ ତୁମକୁ ତୁ ତତେ  ਤੁਸੀਂ ਤੁਹਾਨੂੰ ਤੁਹਾਡਾ ਤੁਹਾਡੀ ਤੂੰ ਤੈਨੂੰ
  நீங்க நீங்கள் உங்களுக்கு நீ உனக்கு  మీరు మీకు మీ నువ్వు నీకు నీ  you`);

/** Words people start with that are not a name: "अच्छा, चाय पियोगी?". */
export const OPENERS = new Set([
  ...list(`
  अच्छा सुनो सुनिए सुनना सुन हाँ हां नहीं ना अरे ओ जी देखो देखिए बताओ बताइए बोलो बोलिए चलो चलिए ठीक तो और आज कल अब अभी
  वैसे फिर शायद मतलब लो लीजिए आओ आइए बैठो बैठिए रुको रुकिए प्लीज़ please ok okay accha achha haan arey are suno sorry hello listen so well
  yes no hey oh now today tomorrow then see look tell come wait right
  बरं ऐक ऐका हो होय नाही अगं अहो बघ बघा सांग सांगा चल चला उद्या मग आता
  আচ্ছা শোনো শোনেন শুনুন শোন হ্যাঁ না আরে ওরে ওমা দেখো দেখুন বলো বলুন চলো ঠিক আজ কাল এখন তাহলে আর এসো
  સારું સાંભળો સાંભળ હા ના અરે જુઓ જો કહો બોલો ચાલો ઠીક આજે કાલે હવે તો અને
  ಸರಿ ಕೇಳಿ ಕೇಳು ಹೌದು ಇಲ್ಲ ಅಯ್ಯೋ ಅರೆ ನೋಡಿ ನೋಡು ಹೇಳಿ ಹೇಳು ಬನ್ನಿ ಇವತ್ತು ನಾಳೆ ಈಗ ಮತ್ತೆ ಹಾಗಾದ್ರೆ
  ശരി കേൾക്കൂ കേട്ടോ അതെ ഇല്ല അയ്യോ നോക്കൂ നോക്ക് പറയൂ വാ ഇന്ന് നാളെ ഇപ്പോൾ പിന്നെ അപ്പോൾ
  ଆଚ୍ଛା ଶୁଣ ଶୁଣନ୍ତୁ ହଁ ନା ଆରେ ଦେଖ ଦେଖନ୍ତୁ କୁହ କୁହନ୍ତୁ ଚାଲ ଠିକ୍ ଆଜି କାଲି ଏବେ ତେବେ
  ਅੱਛਾ ਚੰਗਾ ਸੁਣੋ ਸੁਣ ਹਾਂ ਨਹੀਂ ਨਾ ਅਰੇ ਓਏ ਵੇਖੋ ਦੇਖੋ ਦੱਸੋ ਬੋਲੋ ਚਲੋ ਠੀਕ ਅੱਜ ਕੱਲ੍ਹ ਹੁਣ ਫਿਰ ਤੇ
  சரி கேளுங்க கேளு ஆமா ஆமாம் இல்லை இல்ல அய்யோ பாருங்க பாரு சொல்லுங்க சொல்லு வாங்க இன்னைக்கு நாளைக்கு இப்போ அப்புறம்
  సరే వినండి విను అవును లేదు కాదు అయ్యో అరే చూడండి చూడు చెప్పండి చెప్పు రండి ఈరోజు రేపు ఇప్పుడు తర్వాత`),
  // Food and drink, so "चाय, कॉफ़ी या दूध?" is a choice and not a call to someone named Chai.
  ...list(`
  tea coffee milk water rice roti dal sugar juice curd soup bread fruit chai
  नमक सेब केला आम  apple banana salt
  चाय कॉफ़ी कॉफी दूध पानी चावल रोटी दाल चीनी जूस दही सूप सब्ज़ी सब्जी खीर फल  चहा दूध भात पोळी भाजी साखर
  চা কফি দুধ জল ভাত রুটি ডাল চিনি দই মাছ  ચા કોફી દૂધ પાણી ભાત રોટલી દાળ ખાંડ દહીં  ಟೀ ಚಹಾ ಕಾಫಿ ಹಾಲು ನೀರು ಅನ್ನ ಚಪಾತಿ ಸಕ್ಕರೆ ಮೊಸರು
  ചായ കാപ്പി പാൽ വെള്ളം ചോറ് ചപ്പാത്തി തൈര്  ଚା କଫି କ୍ଷୀର ପାଣି ଭାତ ରୁଟି ଡାଲି ଚିନି ଦହି  ਚਾਹ ਕੌਫੀ ਦੁੱਧ ਪਾਣੀ ਚੌਲ ਰੋਟੀ ਦਾਲ ਖੰਡ ਦਹੀਂ
  டீ காபி பால் தண்ணி தண்ணீர் சாதம் சப்பாத்தி தயிர்  టీ కాఫీ పాలు నీళ్లు అన్నం చపాతీ పెరుగు`),
  ...YOU,
]);

export const KIN = list(`
  पापा मम्मी माँ मां भैया भाभी दीदी चाचा चाची मामा मामी बुआ मौसी मौसा ताऊ ताई बेटा बेटी बच्चों  काका काकू आत्या मावशी वहिनी
  বাবা মা দাদা দিদি বৌদি কাকু কাকা কাকিমা মামা মামি মাসি পিসি ভাই বোন সোনা
  પપ્પા મમ્મી ભાઈ ભાભી બેન બહેન કાકા કાકી મામા મામી ફોઈ માસી બેટા
  ಅಪ್ಪ ಅಮ್ಮ ಅಣ್ಣ ಅಕ್ಕ ಅತ್ತಿಗೆ ಚಿಕ್ಕಪ್ಪ ಚಿಕ್ಕಮ್ಮ ಮಾವ ಅತ್ತೆ ತಮ್ಮ ತಂಗಿ ಪುಟ್ಟ ಪುಟ್ಟಿ
  അച്ഛാ അച്ഛൻ അമ്മേ അമ്മ ചേട്ടാ ചേട്ടൻ ചേച്ചി അനിയാ മാമാ അമ്മായി മോനേ മോളേ മോനെ മോളെ
  ବାପା ମା ମାଆ ଭାଇ ଭାଉଜ ନାନୀ ଦାଦା କକା ଖୁଡ଼ି ମାମୁଁ ମାଇଁ ପିଉସୀ
  ਪਾਪਾ ਮੰਮੀ ਵੀਰੇ ਵੀਰਾ ਭਾਬੀ ਦੀਦੀ ਭੈਣ ਚਾਚਾ ਚਾਚੀ ਮਾਮਾ ਮਾਮੀ ਭੂਆ ਮਾਸੀ ਪੁੱਤ ਬੇਟਾ
  அப்பா அம்மா அண்ணா அண்ணி அக்கா தம்பி தங்கச்சி சித்தப்பா சித்தி மாமா மாமி அத்தை கண்ணா
  నాన్న నాన్నా అమ్మ అమ్మా అన్నయ్య అన్నయ్యా వదిన అక్క అక్కా తమ్ముడు చెల్లి బాబాయ్ పిన్ని మామయ్య అత్తయ్య అత్త బుజ్జి
  papa mummy mom dad brother sister uncle aunty beta`);

const SCRIPT: Record<Lang, RegExp> = {
  hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u, bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u,
  kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u, od: /\p{Script=Oriya}/u, pa: /\p{Script=Gurmukhi}/u,
  ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u, en: /\p{Script=Latin}/u,
};

/** Of the names the family typed, those the app cannot recognise in the language of the table, so no question would reach her. */
export function unknownNames(typed: string, speaks: Lang) {
  return typed.split(",").map((n) => n.trim()).filter((name) => {
    if (!name || SCRIPT[speaks].test(name)) return false;
    const base = name.normalize("NFC").toLowerCase();
    const plain = base.replace(/\s*(ji|जी|ਜੀ|જી)$/, "");
    const forms = [base, plain].flatMap((n) => ELDERS[n] ?? Object.values(ELDERS).filter((row) => row.includes(n)).flat());
    return !forms.some((form) => SCRIPT[speaks].test(form));
  });
}
