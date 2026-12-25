# Kya Hua?

Everyone at dinner laughs. Dadi can't hear well, so she smiles anyway. One tap should tell her what the family is talking about, and whether someone asked her something.

**Status, 25 December 2026:** day one. This is a test page that checks whether the idea works with real, noisy family talk before the app is built.

**[Watch the 53-second concept video](demo/kya-hua-concept.mp4)** (Hindi, with English subtitles). It is an animation of the finished idea, not a recording of the app. The narration is Sarvam Bulbul.

## How the test works

1. Add clips of about 40 seconds, recorded with people who agreed.
2. Each clip is played to Sarvam at normal speed, as if it were a live table.
3. When the clip ends, the app acts as if Dadi had tapped "Kya hua?" and shows what she would see.
4. You mark the answer right or wrong. The page says pass or fail.

It never explains a joke. The topic is a short summary. The quote and the question are always the exact words heard, and a question appears only if someone called her by name.

## Sarvam products used

| Product | Job | Code |
|---|---|---|
| Saaras v4, Realtime | Turns Hinglish table talk into text | `lib/listen.ts` |
| Sarvam 105B | Finds the topic and any question to Dadi | `lib/catchUp.ts` |

## Run it

You need Node 20.9 or later and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
npm install
cp .env.example .env.local   # then paste your key into .env.local
npm run dev
```

Open http://localhost:3210.

## Privacy

Clips go to Sarvam to be transcribed. This app doesn't store them.
