import { parseAnswer } from "./parse.ts";
import { SLOTS, type Rx } from "./types.ts";

/** Turns printed label text into a draft. Staff always confirm it before a patient sees it. */
export function draftFromText(text: string): Rx {
  const flat = text.replace(/\s+/g, " ");
  const rx: Rx = { medicine: "", strength: "", form: /capsule/i.test(flat) ? "capsule" : "tablet", slots: { morning: 0, noon: 0, night: 0 }, food: "any", days: 0 };
  const name = flat.match(/([A-Z][A-Za-z-]{3,})\s+(\d+(?:\.\d+)?\s?(?:mg|mcg|g))\b/);
  if (name) { rx.medicine = name[1]; rx.strength = name[2].replace(/\s?(m?c?g)$/, " $1"); }

  const grid = flat.match(/\b([0-3])\s?[-–+]\s?([0-3])\s?[-–+]\s?([0-3])\b/);
  const line = flat.match(/\btake\b[^]*?(?:\bdays?\b|$)/i)?.[0] ?? flat;
  const said = parseAnswer(line, "en");
  if (grid) SLOTS.forEach((s, i) => (rx.slots[s] = +grid[i + 1]));
  else if (said.slots) for (const s of SLOTS) rx.slots[s] = Math.trunc(said.slots[s] ?? 0);
  rx.food = said.food ?? "any";
  rx.days = said.days ?? 0;
  return rx;
}

export const isComplete = (rx: Rx) => rx.medicine.trim() !== "" && rx.days > 0 && SLOTS.some((s) => rx.slots[s] > 0);
