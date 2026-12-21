import type { Topic } from "./types.ts";

/** first = understood straight away, retry = after re-explaining, staff = needed a person. No patient details. */
export type Visit = { medicine: string; outcome: "first" | "retry" | "staff"; wrong: Topic[] };
const KEY = "sayback-visits";

export function loadVisits(): Visit[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
export function saveVisit(v: Visit) {
  try { localStorage.setItem(KEY, JSON.stringify([...loadVisits(), v].slice(-500))); } catch { /* storage blocked */ }
}
export function clearVisits() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

export function summarise(visits: Visit[]) {
  const n = (o: Visit["outcome"]) => visits.filter((v) => v.outcome === o).length;
  const total = visits.length;
  const count = <K extends string>(keys: K[]) => {
    const m = new Map<K, number>();
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  return {
    total, first: n("first"), retry: n("retry"), staff: n("staff"),
    caught: visits.filter((v) => v.wrong.length > 0).length,
    percent: total ? Math.round((n("first") / total) * 100) : 0,
    topics: count(visits.flatMap((v) => v.wrong)),
    medicines: count(visits.filter((v) => v.wrong.length).map((v) => v.medicine)).slice(0, 4),
  };
}

const rep = (n: number, medicine: string, outcome: Visit["outcome"], ...wrong: Topic[]): Visit[] => Array.from({ length: n }, () => ({ medicine, outcome, wrong }));
/** Made up, and always labelled as demo data on screen. */
export const DEMO: Visit[] = [
  ...rep(9, "Paracetamol", "first"), ...rep(7, "Amoxicillin", "first"), ...rep(8, "Metformin", "first"),
  ...rep(7, "Amoxicillin", "retry", "days"), ...rep(5, "Metformin", "retry", "slots"), ...rep(3, "Paracetamol", "retry", "slots"), ...rep(3, "Metformin", "retry", "food"),
  ...rep(3, "Amoxicillin", "staff", "slots", "days"), ...rep(1, "Metformin", "staff", "slots", "food"),
];
