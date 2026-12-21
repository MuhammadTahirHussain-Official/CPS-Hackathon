# SayBack

**Live demo:** https://muhammadtahirhussain-official.github.io/CPS-Hackathon/

Patients nod, go home, and take the medicine wrong. SayBack checks that they understood **before they leave**.

1. **Scan** the medicine label
2. **Staff approve** the details
3. **Patient hears it** in English, Urdu, Hindi or Spanish
4. **Patient says it back**
5. Correct: picture schedule and reminders. Still wrong: staff are called over.

## What makes it different

- **Hands-free:** explains, asks, then listens by itself.
- **Show with pills:** patients who can't speak, hear or read answer by placing pills on the day.
- **Take-home QR:** the plan opens on the patient's phone in their language, with voice and a dose tracker. The plan stays in the link and is never sent to a server.
- **Clinic insights:** shows which instructions are misunderstood most. Kept on the clinic's device, with no patient details.
- **Works offline** after the first visit. Reading new photos and voice input may still need internet; entering by hand and answering with pills do not.

## Why it is safe

- Nothing reaches a patient until staff approve it.
- AI only turns a photo or speech into data. It is never told the right answer.
- Plain code in `lib/check.ts` decides right or wrong. If an answer is unclear, the app asks again.
- It never diagnoses, suggests a medicine, or changes a dose.

## Run it

```
npm install
npm run dev
npm test
```

Open http://localhost:3100. No key is needed: labels are read on the device and answers use the built-in checker.
For handwriting and freer speech, copy `.env.example` to `.env.local` and add an Anthropic API key.

The live demo is a static copy without the AI routes. To run those online, import this repo into Vercel and set `ANTHROPIC_API_KEY`.

Voice input needs Chrome, Edge or Safari. Typing works everywhere.

## Limits

This is a prototype, not a medical device. It handles one medicine at a time, tablets and capsules only.
It stores no patient identity: only medicine names and results for insights, on the device. The browser's speech service may process audio online, and photos go to Anthropic only if a key is set.
Translations need review by native-speaking clinicians before real use.

## Built with

Next.js, Claude, Tesseract.js, Web Speech API
