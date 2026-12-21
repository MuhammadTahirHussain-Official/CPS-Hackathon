import type { Lang } from "./types";
import { langOf } from "./words";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let run = 0;

function voices(): Promise<SpeechSynthesisVoice[]> {
  const now = speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((done) => {
    const t = setTimeout(() => done(speechSynthesis.getVoices()), 800);
    speechSynthesis.addEventListener("voiceschanged", () => { clearTimeout(t); done(speechSynthesis.getVoices()); }, { once: true });
  });
}

export function hush() {
  run++;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

/** Reads lines one by one. Resolves false if interrupted. Without a matching voice, paces the text silently. */
export async function say(lines: string[], lang: Lang, onLine?: (i: number) => void, onMute?: () => void): Promise<boolean> {
  hush();
  const mine = run;
  const has = typeof speechSynthesis !== "undefined";
  const voice = has ? (await voices()).find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang)) : undefined;
  if (mine !== run) return false;
  if (!voice) onMute?.();
  for (let i = 0; i < lines.length; i++) {
    if (mine !== run) return false;
    onLine?.(i);
    const reading = 700 + lines[i].length * 55;
    if (!voice) { await wait(reading); continue; }
    await Promise.race([
      new Promise<void>((done) => {
        const u = new SpeechSynthesisUtterance(lines[i]);
        u.voice = voice; u.lang = voice.lang; u.rate = 0.9;
        u.onend = u.onerror = () => done();
        speechSynthesis.speak(u);
      }),
      wait(reading * 2.5 + 2000), // some browsers never fire onend
    ]);
    await wait(180);
  }
  return mine === run;
}

type Rec = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start(): void; stop(): void; abort(): void;
};
const Ctor = (): (new () => Rec) | undefined => {
  const g = window as unknown as Record<string, new () => Rec>;
  return g.SpeechRecognition ?? g.webkitSpeechRecognition;
};
export const canListen = () => !!Ctor();

export function listen(lang: Lang, on: { text: (t: string) => void; done: (t: string) => void; fail: () => void }) {
  const C = Ctor();
  if (!C) { on.fail(); return { stop() {}, abort() {} }; }
  const r = new C();
  let heard = "";
  let over = false;
  const fail = () => { if (!over) { over = true; on.fail(); } };
  r.lang = langOf(lang).locale;
  r.interimResults = true;
  r.continuous = false;
  r.onresult = (e) => { heard = Array.from(e.results, (x) => x[0].transcript).join(" "); on.text(heard); };
  r.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") fail(); };
  r.onend = () => { if (!over) { over = true; on.done(heard); } };
  try { r.start(); } catch { fail(); }
  return { stop: () => r.stop(), abort: () => { over = true; r.abort(); } };
}
