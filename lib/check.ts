import { SLOTS, type Heard, type Mark, type Rx, type Slot, type Topic } from "./types.ts";

export type Memory = { slots: Heard["slots"]; dose: number | null; food: Heard["food"]; days: number | null; timesPerDay: number | null };
export const blank: Memory = { slots: null, dose: null, food: null, days: null, timesPerDay: null };

export type Result = {
  marks: Record<Topic, Mark>;
  slotMarks: Record<Slot, "ok" | "wrong">;
  passed: boolean;
  wrong: Topic[];
  missing: Topic[];
};

/** Add a new answer to what was already understood. Later words replace earlier ones. */
export function merge(m: Memory, h: Heard): Memory {
  if (h.unclear) return m;
  const next: Memory = {
    slots: h.slots ?? m.slots,
    dose: h.dose ?? m.dose,
    food: h.food ?? m.food,
    days: h.days ?? m.days,
    timesPerDay: h.timesPerDay ?? (h.slots ? null : m.timesPerDay),
  };
  if (next.slots && next.dose !== null) {
    const filled: Memory["slots"] = {};
    for (const s of SLOTS) if (s in next.slots) filled[s] = h.dose !== null ? h.dose : (next.slots[s] ?? next.dose);
    next.slots = filled;
  }
  return next;
}

/** The only place that decides right or wrong. Plain comparison with the approved prescription. */
export function check(rx: Rx, m: Memory): Result {
  const slotMarks = {} as Result["slotMarks"];
  let slots: Mark;
  const due = SLOTS.filter((s) => rx.slots[s] > 0);

  if (!m.slots) {
    const badDose = m.dose !== null && !due.some((s) => rx.slots[s] === m.dose);
    const badFreq = m.timesPerDay !== null && m.timesPerDay !== due.length;
    slots = badDose || badFreq ? "wrong" : "missing";
    for (const s of SLOTS) slotMarks[s] = slots === "wrong" && rx.slots[s] > 0 ? "wrong" : "ok";
  } else {
    let wrong = false;
    let open = false;
    for (const s of SLOTS) {
      const said = m.slots[s];
      const want = rx.slots[s];
      const bad = said === undefined ? want > 0 : said === null ? want === 0 : said !== want;
      slotMarks[s] = bad ? "wrong" : "ok";
      wrong ||= bad;
      open ||= said === null;
    }
    if (m.timesPerDay !== null && m.timesPerDay !== due.length) wrong = true;
    slots = wrong ? "wrong" : open ? "missing" : "ok";
  }

  const food: Mark =
    rx.food === "any" ? "ok"
    : m.food === null ? "missing"
    : m.food === rx.food || (rx.food !== "before" && m.food !== "before") ? "ok" : "wrong";
  const days: Mark = m.days === null ? "missing" : m.days === rx.days ? "ok" : "wrong";

  const marks = { slots, food, days };
  const by = (k: Mark) => (Object.keys(marks) as Topic[]).filter((t) => marks[t] === k);
  return { marks, slotMarks, wrong: by("wrong"), missing: by("missing"), passed: slots === "ok" && food === "ok" && days === "ok" };
}

/** Forget only what was wrong, so the patient repeats just that part. */
export function forget(m: Memory, topics: Topic[]): Memory {
  const n = { ...m };
  if (topics.includes("slots")) { n.slots = null; n.dose = null; n.timesPerDay = null; }
  if (topics.includes("food")) n.food = null;
  if (topics.includes("days")) n.days = null;
  return n;
}
