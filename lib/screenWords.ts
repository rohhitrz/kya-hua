import type { Lang } from "./languages.ts";

/** Everything on Dadi's own screen, in the language she reads. */
export type ScreenWords = {
  button: string; thinking: string; listening: string; muted: string; stopped: string; resume: string; stop: string;
  unheard: string; failed: string; asked: string;
  yes: string; no: string; again: string; speak: string;
  speaking: string; done: string; youSaid: string; tellAll: string; sayAgain: string; cancel: string;
  telling: string; told: string; notHeard: string; cannotHear: string; cannotSpeak: string;
};

export const SCREEN: Record<Lang, ScreenWords> = {
  hi: {
    button: "क्या हुआ?", thinking: "देख रहे हैं…", listening: "घर की बातें सुन रहा है", muted: "माइक बंद है", stopped: "सुनना रुक गया है", resume: "फिर से सुनें", stop: "बंद करें",
    unheard: "ठीक से सुनाई नहीं दिया।", failed: "अभी नहीं बता पाया। फिर से दबाइए।", asked: "आपसे पूछा",
    yes: "हाँ", no: "नहीं", again: "फिर से बोलो", speak: "बोलकर जवाब",
    speaking: "बोलिए, सुन रहा है", done: "बोल लिया", youSaid: "आपने कहा", tellAll: "सबको सुनाइए", sayAgain: "फिर से बोलें", cancel: "रहने दें",
    telling: "सबको सुना रहा है", told: "सबको सुना दिया", notHeard: "ठीक से सुनाई नहीं दिया। फिर से बोलिए।", cannotHear: "अभी नहीं सुन पाया। फिर से बोलिए।", cannotSpeak: "अभी नहीं बोल पाया। फिर से दबाइए।",
  },
  bn: {
    button: "কী হলো?", thinking: "দেখছি…", listening: "বাড়ির কথা শুনছে", muted: "মাইক বন্ধ আছে", stopped: "শোনা থেমে গেছে", resume: "আবার শুনুন", stop: "বন্ধ করুন",
    unheard: "ঠিকমতো শোনা যায়নি।", failed: "এখন বলা গেল না। আবার টিপুন।", asked: "আপনাকে জিজ্ঞেস করেছে",
    yes: "হ্যাঁ", no: "না", again: "আবার বলো", speak: "মুখে বলুন",
    speaking: "বলুন, শুনছি", done: "বলা হয়েছে", youSaid: "আপনি বলেছেন", tellAll: "সবাইকে শোনান", sayAgain: "আবার বলুন", cancel: "থাক",
    telling: "সবাইকে শোনানো হচ্ছে", told: "সবাইকে শোনানো হয়েছে", notHeard: "ঠিকমতো শোনা যায়নি। আবার বলুন।", cannotHear: "এখন শোনা গেল না। আবার বলুন।", cannotSpeak: "এখন শোনানো গেল না। আবার টিপুন।",
  },
  gu: {
    button: "શું થયું?", thinking: "જોઈએ છીએ…", listening: "ઘરની વાતો સાંભળે છે", muted: "માઇક બંધ છે", stopped: "સાંભળવાનું અટકી ગયું છે", resume: "ફરી સાંભળો", stop: "બંધ કરો",
    unheard: "બરાબર સંભળાયું નહીં.", failed: "હમણાં કહી ન શકાયું. ફરી દબાવો.", asked: "તમને પૂછ્યું",
    yes: "હા", no: "ના", again: "ફરીથી બોલો", speak: "બોલીને જવાબ",
    speaking: "બોલો, સાંભળે છે", done: "બોલી લીધું", youSaid: "તમે કહ્યું", tellAll: "બધાને સંભળાવો", sayAgain: "ફરીથી બોલો", cancel: "રહેવા દો",
    telling: "બધાને સંભળાવે છે", told: "બધાને સંભળાવી દીધું", notHeard: "બરાબર સંભળાયું નહીં. ફરીથી બોલો.", cannotHear: "હમણાં સાંભળી ન શકાયું. ફરીથી બોલો.", cannotSpeak: "હમણાં બોલી ન શકાયું. ફરી દબાવો.",
  },
  kn: {
    button: "ಏನಾಯ್ತು?", thinking: "ನೋಡ್ತಾ ಇದೆ…", listening: "ಮನೆ ಮಾತು ಕೇಳ್ತಾ ಇದೆ", muted: "ಮೈಕ್ ಆಫ್ ಆಗಿದೆ", stopped: "ಕೇಳೋದು ನಿಂತಿದೆ", resume: "ಮತ್ತೆ ಕೇಳಿ", stop: "ನಿಲ್ಲಿಸಿ",
    unheard: "ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ.", failed: "ಈಗ ಹೇಳಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಒತ್ತಿ.", asked: "ನಿಮ್ಮನ್ನು ಕೇಳಿದರು",
    yes: "ಹೌದು", no: "ಇಲ್ಲ", again: "ಮತ್ತೆ ಹೇಳಿ", speak: "ಮಾತಾಡಿ ಉತ್ತರಿಸಿ",
    speaking: "ಮಾತಾಡಿ, ಕೇಳ್ತಾ ಇದೆ", done: "ಹೇಳಿ ಆಯ್ತು", youSaid: "ನೀವು ಹೇಳಿದ್ದು", tellAll: "ಎಲ್ಲರಿಗೂ ಕೇಳಿಸಿ", sayAgain: "ಮತ್ತೆ ಮಾತಾಡಿ", cancel: "ಬೇಡ, ಬಿಡಿ",
    telling: "ಎಲ್ಲರಿಗೂ ಕೇಳಿಸ್ತಾ ಇದೆ", told: "ಎಲ್ಲರಿಗೂ ಕೇಳಿಸಿದೆ", notHeard: "ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಮಾತಾಡಿ.", cannotHear: "ಈಗ ಕೇಳಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಮಾತಾಡಿ.", cannotSpeak: "ಈಗ ಹೇಳಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಒತ್ತಿ.",
  },
  ml: {
    button: "എന്തുണ്ടായി?", thinking: "നോക്കുന്നു…", listening: "വീട്ടിലെ സംസാരം കേൾക്കുന്നു", muted: "മൈക്ക് ഓഫാണ്", stopped: "കേൾക്കുന്നത് നിന്നു", resume: "വീണ്ടും കേൾക്കുക", stop: "നിർത്തുക",
    unheard: "വ്യക്തമായി കേട്ടില്ല.", failed: "ഇപ്പോൾ പറയാൻ പറ്റിയില്ല. വീണ്ടും അമർത്തൂ.", asked: "നിങ്ങളോട് ചോദിച്ചു",
    yes: "അതെ", no: "ഇല്ല", again: "ഒന്നുകൂടി പറയൂ", speak: "സംസാരിച്ച് മറുപടി",
    speaking: "പറയൂ, കേൾക്കുന്നുണ്ട്", done: "പറഞ്ഞു കഴിഞ്ഞു", youSaid: "നിങ്ങൾ പറഞ്ഞത്", tellAll: "എല്ലാവരെയും കേൾപ്പിക്കൂ", sayAgain: "വീണ്ടും പറയാം", cancel: "വേണ്ട, വിടൂ",
    telling: "എല്ലാവരെയും കേൾപ്പിക്കുന്നു", told: "എല്ലാവരെയും കേൾപ്പിച്ചു", notHeard: "വ്യക്തമായി കേട്ടില്ല. വീണ്ടും പറയൂ.", cannotHear: "ഇപ്പോൾ കേൾക്കാൻ പറ്റിയില്ല. വീണ്ടും പറയൂ.", cannotSpeak: "ഇപ്പോൾ പറയാൻ പറ്റിയില്ല. വീണ്ടും അമർത്തൂ.",
  },
  mr: {
    button: "काय झालं?", thinking: "बघत आहे…", listening: "घरातलं बोलणं ऐकत आहे", muted: "माइक बंद आहे", stopped: "ऐकणं थांबलं आहे", resume: "पुन्हा ऐका", stop: "बंद करा",
    unheard: "नीट ऐकू आलं नाही.", failed: "आत्ता सांगता आलं नाही. पुन्हा दाबा.", asked: "तुम्हाला विचारलं",
    yes: "हो", no: "नाही", again: "पुन्हा सांगा", speak: "बोलून उत्तर",
    speaking: "बोला, ऐकत आहे", done: "बोलून झालं", youSaid: "तुम्ही म्हणालात", tellAll: "सगळ्यांना ऐकवा", sayAgain: "पुन्हा बोला", cancel: "राहू द्या",
    telling: "सगळ्यांना ऐकवत आहे", told: "सगळ्यांना ऐकवलं", notHeard: "नीट ऐकू आलं नाही. पुन्हा बोला.", cannotHear: "आत्ता ऐकता आलं नाही. पुन्हा बोला.", cannotSpeak: "आत्ता बोलता आलं नाही. पुन्हा दाबा.",
  },
  od: {
    button: "କଣ ହେଲା?", thinking: "ଦେଖୁଛି…", listening: "ଘର କଥା ଶୁଣୁଛି", muted: "ମାଇକ୍ ବନ୍ଦ ଅଛି", stopped: "ଶୁଣିବା ବନ୍ଦ ହୋଇଯାଇଛି", resume: "ପୁଣି ଶୁଣନ୍ତୁ", stop: "ବନ୍ଦ କରନ୍ତୁ",
    unheard: "ଠିକ୍ ଭାବେ ଶୁଣାଗଲା ନାହିଁ।", failed: "ଏବେ କହି ହେଲା ନାହିଁ। ପୁଣି ଦବାନ୍ତୁ।", asked: "ଆପଣଙ୍କୁ ପଚାରିଲେ",
    yes: "ହଁ", no: "ନା", again: "ପୁଣି କୁହ", speak: "କହି ଉତ୍ତର ଦିଅନ୍ତୁ",
    speaking: "କୁହନ୍ତୁ, ଶୁଣୁଛି", done: "କହିସାରିଲି", youSaid: "ଆପଣ କହିଲେ", tellAll: "ସମସ୍ତଙ୍କୁ ଶୁଣାନ୍ତୁ", sayAgain: "ପୁଣି କୁହନ୍ତୁ", cancel: "ଥାଉ",
    telling: "ସମସ୍ତଙ୍କୁ ଶୁଣାଉଛି", told: "ସମସ୍ତଙ୍କୁ ଶୁଣାଇଦେଲା", notHeard: "ଠିକ୍ ଭାବେ ଶୁଣାଗଲା ନାହିଁ। ପୁଣି କୁହନ୍ତୁ।", cannotHear: "ଏବେ ଶୁଣି ହେଲା ନାହିଁ। ପୁଣି କୁହନ୍ତୁ।", cannotSpeak: "ଏବେ କହି ହେଲା ନାହିଁ। ପୁଣି ଦବାନ୍ତୁ।",
  },
  pa: {
    button: "ਕੀ ਹੋਇਆ?", thinking: "ਦੇਖ ਰਹੇ ਹਾਂ…", listening: "ਘਰ ਦੀਆਂ ਗੱਲਾਂ ਸੁਣ ਰਿਹਾ ਹੈ", muted: "ਮਾਈਕ ਬੰਦ ਹੈ", stopped: "ਸੁਣਨਾ ਰੁਕ ਗਿਆ ਹੈ", resume: "ਫਿਰ ਸੁਣੋ", stop: "ਬੰਦ ਕਰੋ",
    unheard: "ਠੀਕ ਤਰ੍ਹਾਂ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤਾ।", failed: "ਹੁਣੇ ਦੱਸ ਨਹੀਂ ਸਕਿਆ। ਫਿਰ ਦਬਾਓ।", asked: "ਤੁਹਾਨੂੰ ਪੁੱਛਿਆ",
    yes: "ਹਾਂ", no: "ਨਹੀਂ", again: "ਫਿਰ ਤੋਂ ਬੋਲੋ", speak: "ਬੋਲ ਕੇ ਜਵਾਬ",
    speaking: "ਬੋਲੋ, ਸੁਣ ਰਿਹਾ ਹੈ", done: "ਬੋਲ ਲਿਆ", youSaid: "ਤੁਸੀਂ ਕਿਹਾ", tellAll: "ਸਾਰਿਆਂ ਨੂੰ ਸੁਣਾਓ", sayAgain: "ਫਿਰ ਤੋਂ ਬੋਲੋ", cancel: "ਰਹਿਣ ਦਿਓ",
    telling: "ਸਾਰਿਆਂ ਨੂੰ ਸੁਣਾ ਰਿਹਾ ਹੈ", told: "ਸਾਰਿਆਂ ਨੂੰ ਸੁਣਾ ਦਿੱਤਾ", notHeard: "ਠੀਕ ਤਰ੍ਹਾਂ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤਾ। ਫਿਰ ਤੋਂ ਬੋਲੋ।", cannotHear: "ਹੁਣੇ ਸੁਣ ਨਹੀਂ ਸਕਿਆ। ਫਿਰ ਤੋਂ ਬੋਲੋ।", cannotSpeak: "ਹੁਣੇ ਬੋਲ ਨਹੀਂ ਸਕਿਆ। ਫਿਰ ਦਬਾਓ।",
  },
  ta: {
    button: "என்ன ஆச்சு?", thinking: "பார்க்கிறது…", listening: "வீட்டுப் பேச்சைக் கேட்கிறது", muted: "மைக் ஆஃப் ஆகியுள்ளது", stopped: "கேட்பது நின்றுவிட்டது", resume: "மீண்டும் கேட்கவும்", stop: "நிறுத்தவும்",
    unheard: "சரியாகக் கேட்கவில்லை.", failed: "இப்போது சொல்ல முடியவில்லை. மீண்டும் அழுத்தவும்.", asked: "உங்களிடம் கேட்டார்கள்",
    yes: "ஆமாம்", no: "இல்லை", again: "மறுபடியும் சொல்லுங்க", speak: "பேசி பதிலளிக்கவும்",
    speaking: "பேசுங்கள், கேட்கிறது", done: "பேசிவிட்டேன்", youSaid: "நீங்கள் சொன்னது", tellAll: "எல்லோருக்கும் சொல்லவும்", sayAgain: "மீண்டும் பேசவும்", cancel: "விட்டுவிடவும்",
    telling: "எல்லோருக்கும் சொல்கிறது", told: "எல்லோருக்கும் சொல்லியாச்சு", notHeard: "சரியாகக் கேட்கவில்லை. மீண்டும் பேசவும்.", cannotHear: "இப்போது கேட்க முடியவில்லை. மீண்டும் பேசவும்.", cannotSpeak: "இப்போது சொல்ல முடியவில்லை. மீண்டும் அழுத்தவும்.",
  },
  te: {
    button: "ఏమైంది?", thinking: "చూస్తోంది…", listening: "ఇంట్లో మాటలు వింటోంది", muted: "మైక్ ఆఫ్‌లో ఉంది", stopped: "వినడం ఆగిపోయింది", resume: "మళ్ళీ వినండి", stop: "ఆపండి",
    unheard: "సరిగ్గా వినిపించలేదు.", failed: "ఇప్పుడు చెప్పలేకపోయింది. మళ్ళీ నొక్కండి.", asked: "మిమ్మల్ని అడిగారు",
    yes: "అవును", no: "లేదు", again: "మళ్ళీ చెప్పండి", speak: "మాట్లాడి చెప్పండి",
    speaking: "మాట్లాడండి, వింటోంది", done: "చెప్పేశాను", youSaid: "మీరు చెప్పింది", tellAll: "అందరికీ వినిపించండి", sayAgain: "మళ్ళీ మాట్లాడండి", cancel: "వదిలేయండి",
    telling: "అందరికీ వినిపిస్తోంది", told: "అందరికీ వినిపించింది", notHeard: "సరిగ్గా వినిపించలేదు. మళ్ళీ మాట్లాడండి.", cannotHear: "ఇప్పుడు వినలేకపోయింది. మళ్ళీ మాట్లాడండి.", cannotSpeak: "ఇప్పుడు చెప్పలేకపోయింది. మళ్ళీ నొక్కండి.",
  },
  en: {
    button: "What happened?", thinking: "One moment…", listening: "Listening to the family", muted: "The microphone is off", stopped: "Listening has stopped", resume: "Listen again", stop: "Stop",
    unheard: "Could not hear it clearly.", failed: "Could not tell you just now. Press again.", asked: "They asked you",
    yes: "Yes", no: "No", again: "Say it again", speak: "Answer by voice",
    speaking: "Speak, it is listening", done: "I have finished", youSaid: "You said", tellAll: "Tell everyone", sayAgain: "Speak again", cancel: "Leave it",
    telling: "Telling everyone", told: "Everyone has been told", notHeard: "Could not hear it clearly. Speak again.", cannotHear: "Could not listen just now. Speak again.", cannotSpeak: "Could not say it just now. Press again.",
  },
};

/** Smaller type on the round button where the words are long. */
export const buttonSize = (lang: Lang) => ({ "--fit": lang === "ml" ? 0.6 : ["od", "en", "ta"].includes(lang) ? 0.8 : 1 }) as React.CSSProperties;

/** What the phone says aloud for a tap reply, in the language the family speaks. */
export const aloud = (lang: Lang, reply: "yes" | "no" | "again") =>
  SCREEN[lang][reply] + (["hi", "bn", "od", "pa"].includes(lang) ? "।" : ".");
