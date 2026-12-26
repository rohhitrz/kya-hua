/** The sample dinner for people who want to try the app without a table. Everyone in it is a computer voice. */
export const ELDER = "Dadi";
export const NAMES = "Riya, Chintu";

export type Line = { who: string; hi: string; en: string };

export const LINES: Line[] = [
  { who: "Chacha", hi: "भैया, मैंने online कुर्सी मँगवाई थी, आज आ गई।", en: "I ordered a chair online, and it came today." },
  { who: "Mummy", hi: "अरे वाह! कहाँ है, दिखाओ तो?", en: "Oh nice! Where is it? Show us." },
  { who: "Chacha", hi: "ये रही, मेरी हथेली पर।", en: "Here it is, on my palm." },
  { who: "Riya", hi: "हा हा हा! चाचा, ये तो गुड़िया की कुर्सी है!", en: "Ha ha ha! Chacha, this is a doll's chair!" },
  { who: "Papa", hi: "हा हा हा! Size नहीं देखा था क्या?", en: "Ha ha ha! Didn't you check the size?" },
  { who: "Chacha", hi: "Photo में तो बड़ी लग रही थी भैया!", en: "It looked big in the photo!" },
  { who: "Chintu", hi: "चाचा, इस पर मेरा teddy बैठेगा!", en: "Chacha, my teddy will sit on it!" },
  { who: "Mummy", hi: "हा हा हा! कितने की आई ये कुर्सी?", en: "Ha ha ha! How much was this chair?" },
  { who: "Chacha", hi: "बारह सौ रुपये की।", en: "Twelve hundred rupees." },
  { who: "Papa", hi: "बारह सौ? कल ही वापस करो इस कुर्सी को!", en: "Twelve hundred? Return this chair tomorrow!" },
  { who: "Riya", hi: "दादी, आपको और दाल चाहिए क्या?", en: "Dadi, would you like more dal?" },
  { who: "Chintu", hi: "नहीं नहीं, वापस मत करो, मुझे दे दो!", en: "No no, don't return it, give it to me!" },
  { who: "Mummy", hi: "चिंटू, पहले अपनी रोटी ख़त्म करो।", en: "Chintu, finish your roti first." },
  { who: "Papa", hi: "अच्छा सुनो, Sunday को मेले में चलना है ना?", en: "Listen, we're going to the fair on Sunday, right?" },
  { who: "Riya", hi: "हाँ पापा! मुझे बड़ा वाला झूला झूलना है।", en: "Yes Papa! I want to go on the big swing." },
  { who: "Chacha", hi: "पिछली बार झूले पर सबसे ज़्यादा मैं चिल्लाया था!", en: "Last time I screamed the most on the swing!" },
  { who: "Chintu", hi: "मैं तो झूले पर दो बार बैठूँगा!", en: "I'll go on the swing twice!" },
  { who: "Mummy", hi: "मेले के लिए पाँच बजे निकलेंगे, बाद में भीड़ हो जाती है।", en: "We'll leave for the fair at five. It gets crowded later." },
  { who: "Papa", hi: "ठीक है, गाड़ी में petrol मैं भरवा लूँगा।", en: "Okay, I'll fill petrol in the car." },
];

/** What her tap replies say aloud, and the saved Bulbul recording of each. */
export const REPLIES: Record<string, string> = {
  "हाँ।": "/sample/yes.mp3",
  "नहीं।": "/sample/no.mp3",
  "फिर से बोलो।": "/sample/again.mp3",
};
