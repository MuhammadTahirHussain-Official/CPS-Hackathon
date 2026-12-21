export type Lang = "en" | "ur" | "hi" | "es";
export type Slot = "morning" | "noon" | "night";
export type Food = "before" | "after" | "with" | "any";
export const SLOTS: Slot[] = ["morning", "noon", "night"];

export type Rx = {
  medicine: string;
  strength: string;
  form: "tablet" | "capsule";
  slots: Record<Slot, number>; // 0 = none at this time
  food: Food;
  days: number;
};

/** What the patient said. null = not mentioned or not certain. */
export type Heard = {
  slots: Partial<Record<Slot, number | null>> | null; // null dose = time said, amount not
  dose: number | null; // amount said without a time
  food: Exclude<Food, "any"> | null;
  days: number | null;
  timesPerDay: number | null;
  unclear: boolean; // negation, alternatives, hedging: never guess
};

export type Topic = "slots" | "food" | "days";
export type Mark = "ok" | "wrong" | "missing";
