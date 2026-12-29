# Kya Hua?

Everyone at the table laughs. Dadi laughs too, but she did not hear the joke. She has asked "what happened?" so many times that now she just smiles.

Kya Hua? is for her, and for anyone who finds it hard to hear at a full table. The phone sits on the table, and everyone knows it is listening. One tap tells her what the family is talking about and whether someone asked her something, and she can answer.

**Status, 29 December 2026:** working and online. Dadi taps one button, reads what the family is talking about, and answers by tap or by voice. It works in 10 Indian languages and English. It has been tested on a real Android phone with one real voice, and in all its languages with computer-made voices. No real family dinner or elder has tried it yet.

**[Try it live: kya-hua-flame.vercel.app](https://kya-hua-flame.vercel.app)** Opens on the sample dinner. No login, code or microphone needed.

**[Watch the 96-second demo](https://kya-hua-flame.vercel.app/demo.mp4).** Most of it is the live app on a real Android phone: a question she answers with one tap, one she answers in her own voice, and the same talk read in Tamil. Pauses and side comments are cut. The waits for an answer in the Hindi parts are not. The Tamil phone part has no sound from the table. The last part, her spoken answer in Tamil, was recorded on a computer with computer-made voices.

There is also a [53-second concept video](demo/kya-hua-concept.mp4) from the first day. It is an animation of the idea, not the app.

## Try the sample dinner

Open the app; it starts here (`/sample`). It needs no code, login or microphone. Play a 46-second dinner made with computer voices, tap **क्या हुआ?** at any moment, and answer the question Dadi is asked. What was really said is on the page, in Hindi and English, so you can check the answers.

The answers were saved in advance, one for every second, by running this app's own code on the recording (`scripts/sample-dinner.mjs`). Nobody edited them. The page therefore uses no Sarvam credits and can't hit a rate limit. The recording went in directly, not through a microphone, so a real table is harder.

**Trying it with an elder:** let them hold the phone, play the dinner and tap for themselves, without help. The five questions at the end (in Hindi and English) ask what they understood and whether they could read it. Their answers become a WhatsApp message that they choose to send; the app keeps nothing.

## Dadi's screen

Open `/dadi`, enter what the family calls her, and put the phone on the table.

1. The phone listens. The ring around the button moves with the sound it hears.
2. She taps **क्या हुआ?** and reads the topic, the exact words said, and any question asked to her by name.
3. If it isn't sure, it says so: "ठीक से सुनाई नहीं दिया।"
4. If she was asked something, she taps **हाँ**, **नहीं** or **फिर से बोलो**, or says her own answer. She sees her words first, then the phone says them aloud.

Audio is cut into pieces of 8 to 16 seconds at quiet moments, and each piece is sent to Saaras on its own. Each piece starts 2 seconds before the cut, because people pause right after "दादी," and a cut there can lose her name. With cuts forced around her name, this kept the question 40 of 40 times instead of 33. If the connection drops, the piece is kept and sent again when she taps. A piece is used only if a voice stands out from the background. In pure silence or heavy noise, Saaras can write a sensible sentence nobody said, so Dadi sees "ठीक से सुनाई नहीं दिया।" instead.

It helps only elders who can read one of these languages.

## Languages

Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu and English. The family picks two things: what they speak, and what she reads.

- **Same language:** the app listens, writes and speaks in it.
- **Different languages**, such as grandchildren who speak Hindi and a Paati who reads Tamil: Sarvam Translate puts the topic and the question in her language. The words that were really said stay on screen, untranslated. Her answer is spoken to the family in theirs. This adds about 1 to 2 seconds. You can try it on the sample dinner under “Dadi reads in”.

The quote is not translated on purpose. In our trials on quick table talk, the translation sometimes changed who was meant (“brother” became “sister”). The translated topic can be a little wrong too: “Sunday fair” (मेला) often became “Sunday market”, and a name can be left out. We tried Sarvam 105B for this instead, but it made worse mistakes. So the topic as first written, and the words really said, stay below it for the family to check.

**Test on 27 December, run again on 28 December after fixes, with the same totals:** five scenes made with computer voices in each of the 10 languages other than Hindi (50 runs, light fan noise; Bengali, Marathi and Odia were run again after a last fix).

| Check | Result |
|---|---|
| Questions to the elder found | 18 of 20 |
| Invented questions | 0 of 30 |

We wrote some name rules after seeing earlier failures on these same scenes, so expect lower results at a real table. The two misses were in Marathi and Odia. The topics looked right when translated back to English. The words on the screen were checked by Sarvam 105B, not yet by native speakers. Run it with `node --env-file=.env.local scripts/test-languages.mjs`. The rules around the model have their own offline check, which is free: `node scripts/test-rules.mjs`.

**Test on 26 December:** 15 scenes made with computer voices, each at two noise levels (30 runs).

| Check | Result |
|---|---|
| Topic right | 30 of 30 |
| Invented or wrong questions | 0 |
| Questions to Dadi found | 16 of 18 |
| Typical wait after tapping | 0.8 seconds (longest 1.8) |

Her name is not given to Saaras as a hint word. With the hint it caught 17 of 18, but it also heard "Dadi" or "Amma" in 9 of 48 short clips of similar words such as "दाई" and "daddy". Without it, 0 of 48. Missing a question is better than inventing one.

**With steady noise added** (15 scenes at each level):

| Noise | What Dadi sees |
|---|---|
| As loud as the voices | Topic right in 14 of 15; one question came out garbled |
| 4 dB louder | "Could not hear" in 14 of 15 |
| 8 dB louder | "Could not hear" in 15 of 15 |

This check is for steady noise such as fans. A TV or another conversation nearby can still get through.

We used these scenes while building, and chose the wording of the instructions to Sarvam 105B by comparing results on them. Real family talk will be harder. The wait was measured before that last wording change.

## How the clip test works

The page at `/test` checks recorded clips and scores them.

1. Choose what the family speaks and what she reads, then add clips of about 40 seconds, recorded with people who agreed.
2. Each clip goes through the same cutting and checks as the live microphone.
3. When the clip ends, the app acts as if Dadi had tapped "Kya hua?" and shows what she would see.
4. You mark the answer right or wrong. The page says pass or fail.

It never explains a joke. The topic is a short summary. The quote and the question are always the exact words heard, and a question appears only if someone called her by name.

## Sarvam products used

| Product | Job | Code |
|---|---|---|
| Saaras v4 | Turns live Hinglish table talk into text | `lib/table.ts`, `lib/transcribe.ts` |
| Bulbul v4 Flash | Says Dadi's reply aloud | `lib/speak.ts` |
| Sarvam 105B | Finds the topic and any question to Dadi | `lib/catchUp.ts` |
| Sarvam Translate | Puts the topic, the question and her reply in the other language | `lib/translate.ts` |

## Run it

You need Node 20.9 or later and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
npm install
cp .env.example .env.local   # then paste your key into .env.local
npm run dev
```

Open http://localhost:3210 for the sample dinner, http://localhost:3210/dadi for Dadi's screen, or http://localhost:3210/test for the clip test. On a phone, the microphone works only over https.

Before opening it on a phone or putting it online, set `FAMILY_CODE` (8 characters or more) in `.env.local` or on the host, and restart. The sample dinner stays open to everyone, because it spends nothing. Everything else needs the code: each phone asks for it once and remembers it for 30 days. Without a code, the app opens only on the computer running `npm run dev`, so nobody else can spend your Sarvam credits. For the same reason it listens on localhost only; with a code set, `npm run dev -- -H 0.0.0.0` opens it to your network. Calls are also limited per minute. The count is kept in memory, so on a host that runs several copies each copy has its own limit.

## Put it online

The live site is on Vercel and redeploys on every push to `main`. To run your own, import the repo in Vercel. The sample dinner works with no settings. For Dadi's screen, add `SARVAM_API_KEY` and `FAMILY_CODE` as environment variables and deploy again. `vercel.json` runs the server in Mumbai.

## Privacy

Speech goes to Sarvam to be transcribed, and Dadi's replies go there to be spoken. If she reads another language, the topic, the question and her reply also go to Sarvam to be translated. This app doesn't store them. Dadi's screen keeps only about the last minute, in the phone's memory, and forgets it when you stop.
