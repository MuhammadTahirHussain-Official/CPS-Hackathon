import { SLOTS, type Lang, type Rx, type Slot, type Topic } from "./types";

export const LANGS: { id: Lang; name: string; locale: string; rtl?: boolean }[] = [
  { id: "en", name: "English", locale: "en-US" },
  { id: "ur", name: "اردو", locale: "ur-PK", rtl: true },
  { id: "hi", name: "हिन्दी", locale: "hi-IN" },
  { id: "es", name: "Español", locale: "es-ES" },
];
export const langOf = (l: Lang) => LANGS.find((x) => x.id === l)!;

type Words = {
  slot: Record<Slot, string>;
  food: Record<Rx["food"], string>;
  days: (n: number) => string;
  dose: (n: number, form: Rx["form"], s: Slot) => string;
  foodLine: Record<Rx["food"], string>;
  daysLine: (n: number) => string;
  ask: string;
  askFor: Record<Topic, string>;
  right: string; almost: string; again: string; staff: string;
  ready: string; tap: string; listening: string; type: string; hear: string; remind: string;
  speak: string; show: string; finish: string;
  scan: string; tapTaken: string; complete: string;
};

export const WORDS: Record<Lang, Words> = {
  en: {
    slot: { morning: "Morning", noon: "Afternoon", night: "Night" },
    food: { before: "Before food", after: "After food", with: "With food", any: "" },
    days: (n) => `${n} ${n === 1 ? "day" : "days"}`,
    dose: (n, f, s) => `Take ${["", "one", "two", "three"][n] ?? n} ${f}${n === 1 ? "" : "s"} ${{ morning: "in the morning", noon: "in the afternoon", night: "at night" }[s]}.`,
    foodLine: { before: "Take it before food.", after: "Take it after food.", with: "Take it with food.", any: "" },
    daysLine: (n) => `Do this for ${n} ${n === 1 ? "day" : "days"}.`,
    ask: "Now you tell me. How will you take it?",
    askFor: { slots: "How many, and when?", food: "Before or after food?", days: "For how many days?" },
    right: "That's right!", almost: "Almost. Listen again.", again: "Please say that again.", staff: "Someone will help you now.",
    ready: "I'm ready", tap: "Tap to speak", listening: "Listening", type: "Type", hear: "Hear again", remind: "Add reminders",
    speak: "Speak", show: "Show with pills", finish: "This is my answer",
    scan: "Scan to take it home", tapTaken: "Tap when taken", complete: "All done!",
  },
  ur: {
    slot: { morning: "صبح", noon: "دوپہر", night: "رات" },
    food: { before: "کھانے سے پہلے", after: "کھانے کے بعد", with: "کھانے کے ساتھ", any: "" },
    days: (n) => `${n} دن`,
    dose: (n, f, s) => `${{ morning: "صبح", noon: "دوپہر کو", night: "رات کو" }[s]} ${["", "ایک", "دو", "تین"][n] ?? n} ${f === "capsule" ? "کیپسول" : n === 1 ? "گولی" : "گولیاں"} لیں۔`,
    foodLine: { before: "کھانے سے پہلے لیں۔", after: "کھانے کے بعد لیں۔", with: "کھانے کے ساتھ لیں۔", any: "" },
    daysLine: (n) => `یہ دوا ${n} دن تک لیں۔`,
    ask: "اب آپ بتائیں، آپ یہ دوا کیسے لیں گے؟",
    askFor: { slots: "کتنی، اور کس وقت؟", food: "کھانے سے پہلے یا بعد میں؟", days: "کتنے دن تک؟" },
    right: "بالکل ٹھیک!", almost: "تقریباً ٹھیک۔ دوبارہ سنیں۔", again: "براہِ کرم دوبارہ بتائیں۔", staff: "عملہ ابھی آپ کی مدد کرے گا۔",
    ready: "میں تیار ہوں", tap: "بولنے کے لیے دبائیں", listening: "سن رہا ہے", type: "لکھیں", hear: "دوبارہ سنیں", remind: "یاد دہانی لگائیں",
    speak: "بولیں", show: "گولیوں سے دکھائیں", finish: "یہ میرا جواب ہے",
    scan: "اپنے فون سے اسکین کریں", tapTaken: "دوا لینے کے بعد دبائیں", complete: "مکمل!",
  },
  hi: {
    slot: { morning: "सुबह", noon: "दोपहर", night: "रात" },
    food: { before: "खाने से पहले", after: "खाने के बाद", with: "खाने के साथ", any: "" },
    days: (n) => `${n} दिन`,
    dose: (n, f, s) => `${{ morning: "सुबह", noon: "दोपहर को", night: "रात को" }[s]} ${["", "एक", "दो", "तीन"][n] ?? n} ${f === "capsule" ? "कैप्सूल" : n === 1 ? "गोली" : "गोलियाँ"} लें।`,
    foodLine: { before: "खाने से पहले लें।", after: "खाने के बाद लें।", with: "खाने के साथ लें।", any: "" },
    daysLine: (n) => `यह दवा ${n} दिन तक लें।`,
    ask: "अब आप बताइए, आप यह दवा कैसे लेंगे?",
    askFor: { slots: "कितनी, और किस समय?", food: "खाने से पहले या बाद में?", days: "कितने दिन तक?" },
    right: "बिल्कुल सही!", almost: "लगभग सही। फिर से सुनिए।", again: "कृपया फिर से बताइए।", staff: "स्टाफ अभी आपकी मदद करेगा।",
    ready: "मैं तैयार हूँ", tap: "बोलने के लिए दबाएँ", listening: "सुन रहा है", type: "लिखें", hear: "फिर से सुनें", remind: "रिमाइंडर लगाएँ",
    speak: "बोलें", show: "गोलियों से दिखाएँ", finish: "यह मेरा जवाब है",
    scan: "अपने फ़ोन से स्कैन करें", tapTaken: "दवा लेने के बाद दबाएँ", complete: "पूरा हुआ!",
  },
  es: {
    slot: { morning: "Mañana", noon: "Tarde", night: "Noche" },
    food: { before: "Antes de comer", after: "Después de comer", with: "Con comida", any: "" },
    days: (n) => `${n} ${n === 1 ? "día" : "días"}`,
    dose: (n, f, s) => `Tome ${["", "una", "dos", "tres"][n] ?? n} ${f === "capsule" ? "cápsula" : "tableta"}${n === 1 ? "" : "s"} por la ${{ morning: "mañana", noon: "tarde", night: "noche" }[s]}.`,
    foodLine: { before: "Siempre antes de comer.", after: "Siempre después de comer.", with: "Siempre con comida.", any: "" },
    daysLine: (n) => `Durante ${n} ${n === 1 ? "día" : "días"}.`,
    ask: "Ahora dígame usted: ¿cómo la va a tomar?",
    askFor: { slots: "¿Cuántas y cuándo?", food: "¿Antes o después de comer?", days: "¿Durante cuántos días?" },
    right: "¡Correcto!", almost: "Casi. Escuche de nuevo.", again: "Por favor, dígalo otra vez.", staff: "Alguien le ayudará ahora.",
    ready: "Empezar", tap: "Toque para hablar", listening: "Escuchando", type: "Escribir", hear: "Oír de nuevo", remind: "Añadir avisos",
    speak: "Hablar", show: "Mostrar con pastillas", finish: "Esta es mi respuesta",
    scan: "Escanee con su teléfono", tapTaken: "Toque al tomarla", complete: "¡Completado!",
  },
};

export type Line = { text: string; topic: Topic; slot?: Slot };
export function linesFor(rx: Rx, l: Lang, only?: Topic[]): Line[] {
  const w = WORDS[l];
  const all: Line[] = [
    ...SLOTS.filter((s) => rx.slots[s] > 0).map((s) => ({ text: w.dose(rx.slots[s], rx.form, s), topic: "slots" as const, slot: s })),
    ...(rx.food === "any" ? [] : [{ text: w.foodLine[rx.food], topic: "food" as const }]),
    { text: w.daysLine(rx.days), topic: "days" },
  ];
  return only ? all.filter((x) => only.includes(x.topic)) : all;
}
