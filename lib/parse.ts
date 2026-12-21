import type { Heard, Lang, Slot, Topic } from "./types";

type Lexicon = {
  num: Record<string, number>;
  slot: Record<string, Slot>;
  before: RegExp;
  after: RegExp;
  with: RegExp;
  day: string[];
  week: string[];
  month: string[];
  times: string[];
  freq: Record<string, number>;
  unclear: RegExp;
  pre: [RegExp, string][];
};

const B = "(?<![\\p{L}\\p{M}\\p{N}])";
const E = "(?![\\p{L}\\p{M}\\p{N}])";
const w = (s: string) => new RegExp(`${B}(?:${s})${E}`, "u");
const wg = (s: string) => new RegExp(`${B}(?:${s})${E}`, "gu");

// People often type Urdu and Hindi in Latin letters.
const romanNum = { ek: 1, aik: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, panch: 5, paanch: 5, che: 6, chay: 6, saat: 7, sat: 7, aath: 8, das: 10, dus: 10, chaudah: 14, aadhi: 0.5, adhi: 0.5 };
const romanSlot: Record<string, Slot> = { subah: "morning", subha: "morning", nashte: "morning", dopahar: "noon", dopehar: "noon", shaam: "night", sham: "night", raat: "night", rat: "night" };
const romanMeal = "khane|khana|nashte";

const LEX: Record<Lang, Lexicon> = {
  en: {
    num: { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30, half: 0.5 },
    slot: { morning: "morning", mornings: "morning", breakfast: "morning", noon: "noon", afternoon: "noon", midday: "noon", lunch: "noon", evening: "night", night: "night", nights: "night", bedtime: "night", bed: "night", dinner: "night", supper: "night" },
    before: w("before (?:i |my |the |a |every |each |any )?(?:food|meals?|eat|eating|breakfast|lunch|dinner|supper)|empty stomach"),
    after: w("after (?:i |my |the |a |every |each |any )?(?:food|meals?|eat|eating|breakfast|lunch|dinner|supper)"),
    with: w("with (?:my |the |a |every |each |some )?(?:food|meals?|breakfast|lunch|dinner|supper)"),
    day: ["day", "days"], week: ["week", "weeks"], month: ["month", "months"], times: ["time", "times"],
    freq: { once: 1, twice: 2, thrice: 3 },
    unclear: /(?<![\p{L}])(?:not|never|no|or|maybe|n't|dont|cant|skip|stop|except|without|unsure|perhaps)(?![\p{L}])|n['’]t/u,
    pre: [
      [wg("one and a half"), "1.5"],
      [/(?<![\p{L}\p{N}])an? (?=(?:tablet|pill|capsule|week|month)(?!\p{L}))/gu, "1 "],
    ],
  },
  ur: {
    num: { ایک: 1, دو: 2, تین: 3, چار: 4, پانچ: 5, چھ: 6, چھے: 6, سات: 7, آٹھ: 8, نو: 9, دس: 10, چودہ: 14, پندرہ: 15, بیس: 20, تیس: 30, آدھی: 0.5, آدھا: 0.5, ...romanNum },
    slot: { صبح: "morning", ناشتے: "morning", دوپہر: "noon", شام: "night", رات: "night", ...romanSlot },
    before: w(`(?:کھانے|کھانا|ناشتے) (?:کھانے )?سے پہلے|خالی پیٹ|(?:${romanMeal}) se (?:pehle|pehlay|pahle)|khali pait`),
    after: w(`(?:کھانے|کھانا|ناشتے) (?:کھانے )?کے بعد|(?:${romanMeal}) (?:ke|k|kay) baad`),
    with: w(`(?:کھانے|ناشتے) کے ساتھ|(?:${romanMeal}) (?:ke|k|kay) (?:sath|saath)`),
    day: ["دن", "روز", "دنوں", "din"], week: ["ہفتہ", "ہفتے", "ہفتوں", "hafta", "hafte"], month: ["مہینہ", "مہینے", "ماہ"],
    times: ["بار", "دفعہ", "مرتبہ", "baar", "bar", "dafa", "martaba"], freq: {},
    unclear: w("نہیں|نہ|مت|یا|شاید|nahi|nahin|mat|ya|shayad"),
    pre: [],
  },
  hi: {
    num: { एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, छह: 6, छः: 6, छे: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, चौदह: 14, पंद्रह: 15, बीस: 20, तीस: 30, आधी: 0.5, आधा: 0.5, ...romanNum },
    slot: { सुबह: "morning", नाश्ते: "morning", दोपहर: "noon", शाम: "night", रात: "night", ...romanSlot },
    before: w(`(?:खाने|खाना|भोजन|नाश्ते) (?:खाने )?(?:से|के) पहले|खाली पेट|(?:${romanMeal}) se (?:pehle|pahle)|khali pet`),
    after: w(`(?:खाने|खाना|भोजन|नाश्ते) (?:खाने )?के बाद|(?:${romanMeal}) (?:ke|k) baad`),
    with: w(`(?:खाने|भोजन|नाश्ते) के साथ|(?:${romanMeal}) (?:ke|k) (?:sath|saath)`),
    day: ["दिन", "दिनों", "रोज", "din"], week: ["हफ्ते", "हफ्ता", "सप्ताह", "hafte", "hafta"], month: ["महीने", "महीना"],
    times: ["बार", "दफा", "baar", "bar"], freq: {},
    unclear: w("नहीं|नही|न|ना|मत|या|शायद|nahi|nahin|mat|ya|shayad"),
    pre: [],
  },
  es: {
    num: { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, catorce: 14, quince: 15, veinte: 20, treinta: 30, media: 0.5 },
    slot: { manana: "morning", mananas: "morning", desayuno: "morning", desayunar: "morning", mediodia: "noon", tarde: "noon", almuerzo: "noon", almorzar: "noon", noche: "night", noches: "night", cena: "night", cenar: "night" },
    before: w("antes de (?:l |la |las |el |cada )?(?:comer|comidas?|desayunar|desayuno|almorzar|almuerzo|cenar|cena)|antes del (?:desayuno|almuerzo)|en ayunas|estomago vacio"),
    after: w("despues de (?:la |las |cada )?(?:comer|comidas?|desayunar|almorzar|cenar|cena)|despues del (?:desayuno|almuerzo)"),
    with: w("con (?:la |las |el |cada )?(?:comidas?|desayuno|almuerzo|cena|alimentos?)"),
    day: ["dia", "dias"], week: ["semana", "semanas"], month: ["mes", "meses"], times: ["vez", "veces"], freq: {},
    unclear: w("no|nunca|ni|o|quizas?|tal vez|sin"),
    pre: [[wg("medio dia"), "mediodia"]],
  },
};

export function normalise(text: string, lang: Lang): string {
  let t = text.toLowerCase();
  if (lang === "es") t = t.normalize("NFD").replace(/\p{M}/gu, "");
  t = t.normalize("NFC");
  t = t
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
  if (lang === "ur") t = t.replace(/[\u064B-\u0652]/g, "").replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/ه/g, "ہ");
  if (lang === "hi") t = t.replace(/ँ/g, "ं").replace(/़/g, "");
  return t.replace(/\s+/g, " ").trim();
}

const EMPTY: Heard = { slots: null, dose: null, food: null, days: null, timesPerDay: null, unclear: false };

/** Deterministic reading of a spoken answer. Anything uncertain comes back unclear or null. */
export function parseAnswer(text: string, lang: Lang, asked?: Topic): Heard {
  const L = LEX[lang];
  let t = normalise(text, lang);
  if (!t) return { ...EMPTY, unclear: true };
  if (L.unclear.test(t)) return { ...EMPTY, unclear: true };

  const out: Heard = { ...EMPTY };
  const foods = (["before", "after", "with"] as const).filter((k) => L[k].test(t));
  if (foods.length > 1) return { ...EMPTY, unclear: true };
  out.food = foods[0] ?? null;

  for (const [re, to] of L.pre) t = t.replace(re, to);
  // Clock times become times of day.
  t = t.replace(/(\d{1,2})(?::\d\d)? ?([ap])\.? ?m\b\.?/g, (_, h, m) =>
    m === "a" ? " §morning " : [12, 1, 2, 3, 4].includes(+h) ? " §noon " : " §night ");
  t = t.replace(/\d+ ?(?:mg|mcg|ml|g|o'?clock)\b/g, " ").replace(/\d+ ?(?:بجے|बजे)/g, " ");

  const tokens = t.match(/§\p{L}+|\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) ?? [];
  const num = (x?: string) => (x === undefined ? undefined : /^\d/.test(x) ? +x : Object.hasOwn(L.num, x) ? L.num[x] : undefined);
  const events: ({ k: "n"; v: number } | { k: "s"; v: Slot })[] = [];
  const dayCounts: number[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const x = tokens[i];
    const next = tokens[i + 1];
    if (x[0] === "§") { events.push({ k: "s", v: x.slice(1) as Slot }); continue; }
    if (Object.hasOwn(L.freq, x)) { out.timesPerDay = L.freq[x]; continue; }
    const n = num(x);
    if (n !== undefined) {
      if (next && L.day.includes(next)) { dayCounts.push(n); i++; }
      else if (next && L.week.includes(next)) { dayCounts.push(n * 7); i++; }
      else if (next && L.month.includes(next)) { dayCounts.push(n * 30); i++; }
      else if (next && L.times.includes(next)) { out.timesPerDay = n; i++; }
      else if (n < 50) events.push({ k: "n", v: n });
      continue;
    }
    if (Object.hasOwn(L.slot, x)) events.push({ k: "s", v: L.slot[x] });
  }

  const distinctDays = [...new Set(dayCounts)];
  if (distinctDays.length > 1) out.unclear = true;
  out.days = distinctDays.length === 1 ? distinctDays[0] : null;

  const nums = events.filter((e) => e.k === "n").map((e) => e.v as number);
  const slots = [...new Set(events.filter((e) => e.k === "s").map((e) => e.v as Slot))];

  if (!slots.length) {
    if (nums.length === 1) {
      if (asked === "days" && out.days === null) out.days = nums[0];
      else out.dose = nums[0];
    } else if (nums.length > 1) out.unclear = true;
    return out;
  }

  const map: Partial<Record<Slot, number | null>> = {};
  if (nums.length === 0) for (const s of slots) map[s] = null;
  else if (nums.length === 1) for (const s of slots) map[s] = nums[0];
  else if (nums.length === slots.length) slots.forEach((s, i) => (map[s] = nums[i]));
  else if (events[0].k === "n") {
    // "one in the morning and noon, two at night": an amount covers the times after it.
    let current: number | null = null;
    let used = true;
    for (const e of events) {
      if (e.k === "n") { if (!used) out.unclear = true; current = e.v; used = false; }
      else { map[e.v] ??= current; used = true; }
    }
    if (!used) out.unclear = true;
  } else for (const s of slots) map[s] = null;
  out.slots = map;
  return out;
}
