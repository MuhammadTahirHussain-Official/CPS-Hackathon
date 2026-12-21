import { SLOTS, type Food, type Lang, type Rx } from "./types.ts";

const FOODS: Food[] = ["any", "before", "after", "with"];
const LANG_IDS: Lang[] = ["en", "ur", "hi", "es"];
export type Plan = { rx: Rx; lang: Lang; id: string };

/** The whole plan lives after the # in the link, so it is never sent to any server. */
export function encodePlan(rx: Rx, lang: Lang, id = Date.now().toString(36)): string {
  const data = [1, rx.medicine, rx.strength, rx.form === "capsule" ? 1 : 0, ...SLOTS.map((s) => rx.slots[s]), FOODS.indexOf(rx.food), rx.days, LANG_IDS.indexOf(lang), id];
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Links can be edited by anyone, so every field is checked. Returns null for anything unexpected. */
export function decodePlan(code: string): Plan | null {
  try {
    const raw = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0)))) as unknown[];
    const int = (x: unknown, lo: number, hi: number) => Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi;
    const text = (x: unknown, max: number) => typeof x === "string" && x.length <= max;
    if (!Array.isArray(d) || d.length !== 11 || d[0] !== 1 || !text(d[1], 60) || !d[1] || !text(d[2], 20) || !int(d[3], 0, 1)) return null;
    if (![d[4], d[5], d[6]].every((x) => int(x, 0, 3)) || !int(d[7], 0, 3) || !int(d[8], 1, 90) || !int(d[9], 0, 3) || !text(d[10], 16)) return null;
    const [morning, noon, night] = d.slice(4, 7) as number[];
    if (morning + noon + night === 0) return null;
    return {
      rx: { medicine: d[1] as string, strength: d[2] as string, form: d[3] ? "capsule" : "tablet", slots: { morning, noon, night }, food: FOODS[d[7] as number], days: d[8] as number },
      lang: LANG_IDS[d[9] as number],
      id: d[10] as string,
    };
  } catch {
    return null;
  }
}
