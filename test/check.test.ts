import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAnswer } from "../lib/parse.ts";
import { blank, check, forget, merge } from "../lib/check.ts";
import { draftFromText } from "../lib/ocr.ts";
import { decodePlan, encodePlan } from "../lib/plan.ts";
import { DEMO, summarise } from "../lib/visits.ts";
import type { Lang, Rx, Topic } from "../lib/types.ts";

const rx: Rx = { medicine: "Amoxicillin", strength: "500 mg", form: "capsule", slots: { morning: 1, noon: 0, night: 1 }, food: "after", days: 5 };
const run = (t: string, l: Lang = "en", r = rx) => check(r, merge(blank, parseAnswer(t, l)));

const right: [Lang, string][] = [
  ["en", "One tablet in the morning and one at night after food for five days"],
  ["en", "I take 1 in the morning and night, after eating, for 5 days"],
  ["en", "a tablet after breakfast and a tablet after dinner for 5 days"],
  ["en", "one at 8 am and one at 8 pm after meals for 5 days"],
  ["en", "twice a day, one in the morning, one at night, after food, five days"],
  ["ur", "صبح ایک گولی اور رات کو ایک گولی کھانے کے بعد پانچ دن"],
  ["ur", "ایک گولی صبح اور شام کھانے کے بعد ۵ دن تک"],
  ["ur", "subah aik goli raat ko aik goli khane ke baad paanch din"],
  ["hi", "सुबह एक गोली और रात को एक गोली खाने के बाद पाँच दिन"],
  ["hi", "एक गोली सुबह शाम खाने के बाद ५ दिन"],
  ["es", "Una tableta por la mañana y una por la noche después de comer durante cinco días"],
  ["es", "una por la mañana y una en la noche con la comida, 5 días"],
];
for (const [l, t] of right) test(`right ${l}: ${t}`, () => assert.equal(run(t, l).passed, true, JSON.stringify(parseAnswer(t, l))));

const wrong: [Lang, string, Topic][] = [
  ["en", "Two tablets in the morning", "slots"],
  ["en", "two in the morning and two at night after food for five days", "slots"],
  ["en", "one in the morning and two at night after food for five days", "slots"],
  ["en", "one in the morning after food for five days", "slots"],
  ["en", "one in the morning, afternoon and night after food for 5 days", "slots"],
  ["en", "one morning and night before food for five days", "food"],
  ["en", "one morning and night after food for seven days", "days"],
  ["en", "one morning and night after food for a week", "days"],
  ["en", "three times a day", "slots"],
  ["ur", "صبح دو گولیاں", "slots"],
  ["ur", "صبح ایک اور رات کو دو گولیاں کھانے کے بعد پانچ دن", "slots"],
  ["ur", "صبح اور رات ایک گولی کھانے سے پہلے پانچ دن", "food"],
  ["hi", "सुबह दो गोली", "slots"],
  ["hi", "सुबह रात एक गोली खाने के बाद सात दिन", "days"],
  ["es", "dos por la mañana", "slots"],
  ["es", "una por la mañana y una por la noche antes de comer cinco días", "food"],
];
for (const [l, t, k] of wrong) test(`wrong ${l}: ${t}`, () => { const r = run(t, l); assert.equal(r.passed, false); assert.ok(r.wrong.includes(k), JSON.stringify(r)); });

const never: [Lang, string][] = [
  ["en", "one or two in the morning and night after food for five days"],
  ["en", "I don't know"], ["en", "yes"], ["en", ""],
  ["en", "not one in the morning and night after food for five days"],
  ["en", "morning and night after food for five days"],
  ["en", "one in the morning and night"],
  ["en", "morning one two night after food for five days three"],
  ["ur", "جی ہاں"], ["ur", "صبح ایک یا دو گولی رات ایک کھانے کے بعد پانچ دن"],
  ["hi", "हाँ समझ गया"], ["es", "sí, entiendo"],
];
for (const [l, t] of never) test(`never passes ${l}: ${t}`, () => assert.equal(run(t, l).passed, false));

test("asks only for what is missing, and accepts a bare number for days", () => {
  let m = merge(blank, parseAnswer("one in the morning and night after food", "en"));
  assert.deepEqual(check(rx, m).missing, ["days"]);
  m = merge(m, parseAnswer("five", "en", "days"));
  assert.equal(check(rx, m).passed, true);
});
test("keeps correct parts after a mistake", () => {
  let m = merge(blank, parseAnswer("two in the morning after food for five days", "en"));
  const r = check(rx, m);
  assert.deepEqual(r.wrong, ["slots"]);
  m = merge(forget(m, r.wrong), parseAnswer("one in the morning and one at night", "en"));
  assert.equal(check(rx, m).passed, true);
});
test("amount can follow the times", () => {
  let m = merge(blank, parseAnswer("morning and night after food for five days", "en"));
  assert.deepEqual(check(rx, m).missing, ["slots"]);
  assert.equal(check(rx, merge(m, parseAnswer("two", "en", "slots"))).passed, false);
  assert.equal(check(rx, merge(m, parseAnswer("one", "en", "slots"))).passed, true);
});
test("reads a printed label", () => {
  const d = draftFromText("CITY PHARMACY\nAmoxicillin 500 mg\nTake 1 capsule in the morning and\n1 capsule at night after food\nfor 5 days.\nQty 10");
  assert.deepEqual(d, rx);
});
test("reads 1-0-1 notation", () => assert.deepEqual(draftFromText("Tab Metformin 500mg 1-0-1 after food x 30 days").slots, { morning: 1, noon: 0, night: 1 }));
test("take-home link round-trips, any script", () => {
  const p = decodePlan(encodePlan({ ...rx, medicine: "پیراسیٹامول" }, "ur", "abc"));
  assert.deepEqual(p, { rx: { ...rx, medicine: "پیراسیٹامول" }, lang: "ur", id: "abc" });
});
test("take-home link rejects tampering", () => {
  const enc = (d: unknown) => btoa(JSON.stringify(d));
  for (const bad of ["", "x", enc({}), enc([1, "A", "", 0, 9, 0, 0, 0, 5, 0, "a"]), enc([1, "A", "", 0, 0, 0, 0, 0, 5, 0, "a"]), enc([1, "A", "", 0, 1, 0, 0, 0, 500, 0, "a"]), enc([1, "A", "", 0, "1", 0, 0, 0, 5, 0, "a"])])
    assert.equal(decodePlan(bad), null);
});
test("insights add up", () => {
  const s = summarise(DEMO);
  assert.equal(s.first + s.retry + s.staff, s.total);
  assert.equal(s.caught, s.retry + s.staff);
  assert.equal(summarise([]).percent, 0);
});
