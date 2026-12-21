"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Camera, HandHelping, Minus, Plus, ChartNoAxesColumn, Check, Hand, Keyboard, Mic, RotateCcw, SendHorizontal, Sunrise, Utensils, Volume2, VolumeX } from "lucide-react";
import { Insights, Pills, Qr, TakeHome, Tile, type TileState } from "./parts";
import { blank, check, forget, merge, type Memory, type Result } from "@/lib/check";
import { draftFromText, isComplete } from "@/lib/ocr";
import { parseAnswer } from "@/lib/parse";
import { decodePlan, encodePlan, type Plan } from "@/lib/plan";
import { canListen, hush, listen, say } from "@/lib/speech";
import { SLOTS, type Food, type Heard, type Lang, type Rx, type Topic } from "@/lib/types";
import { saveVisit } from "@/lib/visits";
import { LANGS, WORDS, langOf, linesFor, type Line } from "@/lib/words";

type Screen = "home" | "reading" | "confirm" | "explain" | "answer" | "fix" | "done" | "staff" | "insights" | "plan";
const EMPTY: Rx = { medicine: "", strength: "", form: "tablet", slots: { morning: 0, noon: 0, night: 0 }, food: "any", days: 0 };
const BASE = process.env.NEXT_PUBLIC_BASE ?? "";
const HAS_API = !BASE; // the GitHub Pages copy is static and has no AI routes
const SAMPLE = `${BASE}/sample-label.svg`;
const SAMPLE_TEXT = "Amoxicillin 500 mg Take 1 capsule in the morning and 1 capsule at night after food for 5 days."; // used if the reader is slow to download
const post = (url: string, body: unknown, ms: number) =>
  fetch(BASE + url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });

async function toJpeg(src: string): Promise<string> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const k = Math.min(1, 1568 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.88);
}

async function readLabel(image: string): Promise<Rx> {
  if (HAS_API) try {
    const r = await post("/api/scan", { image }, 28_000);
    if (r.ok) {
      const rx = (await r.json()) as Rx;
      return { ...rx, days: Math.min(90, Math.max(0, rx.days)) };
    }
  } catch { /* fall through to on-device reading */ }
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");
  try {
    return draftFromText((await worker.recognize(image)).data.text);
  } finally {
    await worker.terminate();
  }
}

async function understand(text: string, lang: Lang, asked?: Topic): Promise<Heard> {
  if (HAS_API) try {
    const r = await post("/api/listen", { text, asked }, 9000);
    if (r.ok) return (await r.json()) as Heard;
  } catch { /* fall through to the built-in reader */ }
  return parseAnswer(text, lang, asked);
}

export default function Page() {
  const [screen, setScreen] = useState<Screen>("home");
  const [rx, setRx] = useState<Rx>(EMPTY);
  const [lang, setLang] = useState<Lang>("en");
  const [photo, setPhoto] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [line, setLine] = useState<Line | null>(null);
  const [mute, setMute] = useState(false);
  const [mem, setMem] = useState<Memory>(blank);
  const [result, setResult] = useState<Result | null>(null);
  const [prompt, setPrompt] = useState("");
  const [asked, setAsked] = useState<Topic | undefined>();
  const [tries, setTries] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [heard, setHeard] = useState("");
  const [mic, setMic] = useState<"idle" | "on" | "busy">("idle");
  const [mode, setMode] = useState<"speak" | "type" | "show">("speak");
  const [shown, setShown] = useState<{ slots: Rx["slots"]; food: Heard["food"]; days: number }>({ slots: EMPTY.slots, food: null, days: 0 });
  const [draft, setDraft] = useState("");
  const rec = useRef<{ stop(): void; abort(): void } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const session = useRef(0);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [link, setLink] = useState("");
  const mistakes = useRef(new Set<Topic>());
  const counted = useRef(false);

  const w = WORDS[lang];
  const L = langOf(lang);
  const local = { lang, dir: L.rtl ? "rtl" : "ltr" } as const;
  const patient = ["explain", "answer", "fix", "done", "staff"].includes(screen);

  const quiet = useCallback(() => {
    session.current++;
    hush();
    rec.current?.abort();
    rec.current = null;
    setMic("idle");
    setLine(null);
  }, []);
  useEffect(() => () => { hush(); rec.current?.abort(); }, []);

  useEffect(() => {
    const open = () => {
      const found = decodePlan(location.hash.slice(1));
      if (found) { setPlan(found); setScreen("plan"); }
    };
    open();
    addEventListener("hashchange", open);
    return () => removeEventListener("hashchange", open);
  }, []);

  // Offline copy: keep everything this page loaded, then let the service worker keep it fresh.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(`${BASE}/sw.js`).then(() => navigator.serviceWorker.ready).then(async () => {
      const cache = await caches.open("sayback");
      const files = performance.getEntriesByType("resource").map((r) => r.name).filter((u) => u.startsWith(location.origin) && !u.includes("/api/"));
      await Promise.allSettled([`${BASE}/`, SAMPLE, ...files].map((u) => cache.add(u)));
    }).catch(() => { /* still works online */ });
  }, []);

  const goHome = () => { if (location.hash) history.replaceState(null, "", location.pathname); quiet(); setScreen("home"); setRx(EMPTY); setPhoto(null); setNotice(""); };

  async function scan(src: string) {
    const mine = ++session.current;
    setPhoto(null);
    setNotice("");
    setScreen("reading");
    try {
      const jpg = await toJpeg(src);
      if (mine !== session.current) return;
      setPhoto(jpg);
      const sample = src === SAMPLE;
      const late = new Promise<Rx>((ok, no) => setTimeout(() => (sample ? ok(draftFromText(SAMPLE_TEXT)) : no(new Error("slow"))), sample ? 8_000 : 60_000));
      const next = await Promise.race([sample ? readLabel(jpg).catch(() => draftFromText(SAMPLE_TEXT)) : readLabel(jpg), late]);
      if (mine !== session.current) return;
      setRx(next);
      setNotice(isComplete(next) ? "" : "Please fill in what's missing.");
    } catch {
      if (mine !== session.current) return;
      setRx(EMPTY);
      setNotice("Couldn't read the photo. Please fill it in.");
    }
    setScreen("confirm");
  }

  async function explain(only?: Topic[]) {
    quiet();
    setMute(false);
    setScreen(only ? "fix" : "explain");
    const lines = linesFor(rx, lang, only);
    const intro = only ? [w.almost] : [];
    let spoken = true;
    const finished = await say([...intro, ...lines.map((l) => l.text)], lang, (i) => setLine(lines[i - intro.length] ?? null), () => { spoken = false; setMute(true); });
    if (!finished) return;
    setLine(null);
    // Hands-free: ask as soon as the explanation ends. Without a voice, the patient sets the pace.
    if (spoken && modeNow.current === "speak" && canListen()) ask(w.ask);
  }

  function begin(again = false) {
    if (!again) counted.current = false;
    mistakes.current.clear();
    setMem(blank); setResult(null); setTries(0); setRounds(0); setAsked(undefined); setMode(canListen() ? "speak" : "show");
    void explain();
  }

  function ask(text: string, topic?: Topic) {
    quiet();
    setPrompt(text); setAsked(topic); setHeard(""); setDraft("");
    setScreen("answer");
    void say([text], lang).then((finished) => { if (finished && modeNow.current === "speak" && canListen()) openMic(); });
  }

  function startMic() {
    if (mic === "on") { rec.current?.stop(); return; }
    hush();
    openMic();
  }

  function openMic() {
    setHeard("");
    setMic("on");
    rec.current = listen(lang, {
      text: setHeard,
      done: (t) => { setMic("idle"); if (t.trim()) void latest.current(t); },
      fail: () => { setMic("idle"); pick("show"); },
    });
  }

  function count(outcome: "first" | "retry" | "staff") {
    if (counted.current) return;
    counted.current = true;
    saveVisit({ medicine: rx.medicine.trim(), outcome, wrong: [...mistakes.current] });
  }

  async function answer(text: string) {
    hush();
    setHeard(text);
    setMic("busy");
    const mine = session.current;
    const h = await understand(text, lang, asked);
    if (mine !== session.current) return;
    setMic("idle");
    judge(h);
  }

  function pick(m: "speak" | "type" | "show") {
    rec.current?.abort();
    hush();
    setMic("idle");
    setMode(m);
  }

  // Keep what the patient already got right, so they only redo the rest.
  useEffect(() => {
    if (screen !== "answer") return;
    setShown({ slots: { morning: mem.slots?.morning ?? 0, noon: mem.slots?.noon ?? 0, night: mem.slots?.night ?? 0 }, food: mem.food, days: mem.days ?? 0 });
  }, [screen, mem]);

  function submitShown() {
    const slots = Object.fromEntries(SLOTS.filter((s) => shown.slots[s]).map((s) => [s, shown.slots[s]]));
    judge({ slots, food: shown.food, days: shown.days, dose: null, timesPerDay: null, unclear: false });
  }

  function judge(h: Heard) {
    const next = merge(mem, h);
    const r = check(rx, next);
    const round = rounds + 1;
    const learned = JSON.stringify(next) !== JSON.stringify(mem);
    const t = tries + (r.wrong.length || !learned ? 1 : 0);
    setRounds(round); setTries(t); setResult(r);
    for (const topic of r.wrong) mistakes.current.add(topic);

    if (r.passed) {
      setMem(next);
      setLink(`${location.origin}${location.pathname}#${encodePlan(rx, lang)}`);
      setScreen("done");
      count(t === 0 ? "first" : "retry");
      void say([w.right], lang);
    } else if ((t >= 2 && r.wrong.length) || t >= 3 || round >= 6) {
      setMem(next);
      setScreen("staff");
      count("staff");
      void say([w.staff], lang);
    } else if (r.wrong.length) {
      setMem(forget(next, r.wrong));
      void explain(r.wrong);
    } else {
      setMem(next);
      if (learned) ask(w.askFor[r.missing[0]], r.missing[0]);
      else ask(w.again, asked);
    }
  }

  // Speech callbacks outlive a render, so they always go through the newest version.
  const latest = useRef(answer);
  const modeNow = useRef(mode);
  latest.current = answer;
  modeNow.current = mode;

  const showsHeard = screen === "answer" || screen === "staff"; // never show the answer while asking
  const v = screen === "staff" ? WORDS.en : w;
  const tiles = SLOTS.map((s) => {
    const due = rx.slots[s] > 0;
    const said = mem.slots?.[s];
    let state: TileState = due ? (screen === "done" ? "ok" : "due") : "off";
    if (showsHeard) state = !mem.slots || said === null ? "blank" : said ? "due" : "off";
    const flagged = (screen === "fix" || screen === "staff") && result?.marks.slots === "wrong" && result.slotMarks[s] === "wrong";
    if (flagged) state = "wrong";
    return <Tile key={s} slot={s} label={v.slot[s]} n={showsHeard ? (said ?? 0) : rx.slots[s]} state={state} live={line?.slot === s} />;
  });

  const bad = (t: Topic) => (screen === "fix" || screen === "staff") && result?.marks[t] === "wrong";
  const foodText = showsHeard ? (mem.food ? v.food[mem.food] : "?") : v.food[rx.food];
  const daysText = showsHeard ? (mem.days !== null ? v.days(mem.days) : "?") : v.days(rx.days);
  const fact = (t: Topic, text: string, icon: React.ReactNode) => (
    <span className={`fact ${bad(t) ? "wrong" : ""} ${line?.topic === t ? "live" : ""} ${text === "?" ? "blank" : ""}`}>{icon}{text}</span>
  );
  const facts = (
    <div className="facts">
      {rx.food !== "any" && fact("food", foodText, <Utensils size={18} aria-hidden />)}
      {fact("days", daysText, <CalendarDays size={18} aria-hidden />)}
    </div>
  );

  return (
    <main className={`app ${screen}`}>
      <header>
        {screen === "home" || screen === "plan" ? <span className="brand"><i className="pill" />SayBack</span> : (
          <button className="icon-btn" aria-label="Start over" onClick={goHome}><ArrowLeft size={22} /></button>
        )}
        {screen === "home" && <button className="icon-btn end" aria-label="Clinic insights" onClick={() => setScreen("insights")}><ChartNoAxesColumn size={24} /></button>}
        {screen === "insights" && <span className="med">Clinic insights</span>}
        {patient && <span className="med">{rx.medicine} {rx.strength}</span>}
      </header>

      {screen === "plan" && plan && <TakeHome key={plan.id} plan={plan} />}
      {screen === "insights" && <Insights />}

      {screen === "home" && (
        <section className="home-body">
          <div className="hero" aria-hidden>
            <div className="bubble b1"><Volume2 size={26} /><Sunrise size={26} /><Pills n={1} /></div>
            <div className="bubble b2"><Mic size={26} /><Sunrise size={26} /><Pills n={2} /></div>
            <div className="bubble b3"><Mic size={26} /><Sunrise size={26} /><Pills n={1} /><Check size={26} strokeWidth={3} /></div>
          </div>
          <h1>Hear it.<br />Say it back.</h1>
          <p>Know your patient understood.</p>
          <div className="actions">
            <button className="primary" onClick={() => file.current?.click()}><Camera size={22} />Scan medicine</button>
            <div className="pair">
              <button className="soft" onClick={() => scan(SAMPLE)}>Try a sample</button>
              <button className="soft" onClick={() => { setRx(EMPTY); setPhoto(null); setNotice(""); setScreen("confirm"); }}>Enter by hand</button>
            </div>
          </div>
          <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const url = URL.createObjectURL(f);
            await scan(url);
            URL.revokeObjectURL(url);
          }} />
        </section>
      )}

      {screen === "reading" && (
        <section className="center" role="status">
          <div className="scanner">{photo && <img src={photo} alt="" />}<i /></div>
          <h2>Reading label</h2>
        </section>
      )}

      {screen === "confirm" && (
        <section className="form">
          <h2>Check the details</h2>
          {notice && <p className="notice" role="status">{notice}</p>}
          {photo && <img className="thumb" src={photo} alt="Scanned label" />}
          <div className="row">
            <label className="grow">Medicine<input value={rx.medicine} maxLength={60} autoComplete="off" onChange={(e) => setRx({ ...rx, medicine: e.target.value })} /></label>
            <label className="short">Strength<input value={rx.strength} maxLength={20} autoComplete="off" onChange={(e) => setRx({ ...rx, strength: e.target.value })} /></label>
          </div>
          <div className="tiles">
            {SLOTS.map((s) => (
              <Tile key={s} slot={s} label={WORDS.en.slot[s]} n={rx.slots[s]} state={rx.slots[s] ? "due" : "off"}
                onStep={(d) => setRx({ ...rx, slots: { ...rx.slots, [s]: Math.min(3, Math.max(0, rx.slots[s] + d)) } })} />
            ))}
          </div>
          <div className="row">
            <label className="grow">Form<select value={rx.form} onChange={(e) => setRx({ ...rx, form: e.target.value as Rx["form"] })}>
              <option value="tablet">Tablet</option><option value="capsule">Capsule</option></select></label>
            <label className="grow">Food<select value={rx.food} onChange={(e) => setRx({ ...rx, food: e.target.value as Food })}>
              <option value="any">Any time</option><option value="before">Before</option><option value="after">After</option><option value="with">With</option></select></label>
            <label className="tiny">Days<input type="number" inputMode="numeric" min={1} max={90} value={rx.days || ""}
              onChange={(e) => setRx({ ...rx, days: Math.min(90, Math.max(0, Math.floor(+e.target.value || 0))) })} /></label>
          </div>
          <fieldset className="langs"><legend>Patient speaks</legend>
            {LANGS.map((l) => <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.name}</button>)}
          </fieldset>
          <button className="primary" disabled={!isComplete(rx)} onClick={() => begin()}><Check size={22} />Approve</button>
        </section>
      )}

      {(screen === "explain" || screen === "fix") && (
        <section className="talk" {...local}>
          {screen === "fix" && <h2 className="warn">{w.almost}</h2>}
          <div className="tiles">{tiles}</div>
          {facts}
          <p className="line" aria-live="polite">{line?.text ?? ""}</p>
          {mute && <p className="mute" lang="en" dir="ltr"><VolumeX size={16} aria-hidden />No voice for this language here</p>}
          <div className="actions">
            <button className="primary" onClick={() => ask(w.ask)}><Mic size={22} />{w.ready}</button>
            <button className="soft" onClick={() => explain(screen === "fix" ? result?.wrong : undefined)}><Volume2 size={20} />{w.hear}</button>
          </div>
        </section>
      )}

      {screen === "answer" && (
        <section className="talk" {...local}>
          <h2>{prompt}</h2>
          {mode === "show" ? (
            <>
              <div className="tiles">
                {SLOTS.map((s) => <Tile key={s} slot={s} label={w.slot[s]} n={shown.slots[s]} state={shown.slots[s] ? "due" : "off"}
                  onStep={(d) => setShown({ ...shown, slots: { ...shown.slots, [s]: Math.min(3, Math.max(0, shown.slots[s] + d)) } })} />)}
              </div>
              {rx.food !== "any" && (
                <div className="choices">
                  {(["before", "with", "after"] as const).map((f) => <button key={f} aria-pressed={shown.food === f} onClick={() => setShown({ ...shown, food: f })}>{w.food[f]}</button>)}
                </div>
              )}
              <div className="day-step">
                <button aria-label="Fewer days" disabled={!shown.days} onClick={() => setShown({ ...shown, days: shown.days - 1 })}><Minus size={22} /></button>
                <span><CalendarDays size={20} aria-hidden />{shown.days ? w.days(shown.days) : "?"}</span>
                <button aria-label="More days" disabled={shown.days >= 90} onClick={() => setShown({ ...shown, days: shown.days + 1 })}><Plus size={22} /></button>
              </div>
            </>
          ) : (
            <>
              <div className="tiles">{tiles}</div>
              {facts}
            </>
          )}
          <p className="line said" aria-live="polite">{heard && `“${heard}”`}</p>
          <div className="actions mic-area">
            {mode === "show" ? (
              <button className="primary wide" disabled={!SLOTS.some((s) => shown.slots[s]) || !shown.days || (rx.food !== "any" && !shown.food)} onClick={submitShown}><Check size={22} />{w.finish}</button>
            ) : mode === "type" ? (
              <form className="type" onSubmit={(e) => { e.preventDefault(); if (draft.trim() && mic === "idle") void answer(draft); }}>
                <input autoFocus aria-label={w.type} placeholder={w.type} value={draft} maxLength={300} onChange={(e) => setDraft(e.target.value)} />
                <button aria-label="Send" disabled={!draft.trim() || mic === "busy"}><SendHorizontal size={22} /></button>
              </form>
            ) : (
              <button className={`mic ${mic}`} aria-label={mic === "on" ? w.listening : w.tap} disabled={mic === "busy"} onClick={startMic}><Mic size={40} /></button>
            )}
            {mode === "speak" && <span className="mic-label" aria-hidden>{mic === "on" ? w.listening : w.tap}</span>}
            <div className="ghosts">
              <button className="ghost" onClick={() => explain()}><Volume2 size={22} />{w.hear}</button>
              {mode !== "speak" && canListen() && <button className="ghost" onClick={() => pick("speak")}><Mic size={22} />{w.speak}</button>}
              {mode !== "type" && <button className="ghost" onClick={() => pick("type")}><Keyboard size={22} />{w.type}</button>}
              {mode !== "show" && <button className="ghost" onClick={() => pick("show")}><HandHelping size={22} />{w.show}</button>}
            </div>
          </div>
        </section>
      )}

      {screen === "done" && (
        <section className="talk" {...local}>
          <div className="badge good"><Check size={44} strokeWidth={3} /></div>
          <h2 className="ok-text">{w.right}</h2>
          <div className="tiles">{tiles}</div>
          <Qr url={link} label={w.scan} />
          <div className="actions">
            <button className="primary" lang="en" dir="ltr" onClick={goHome}>Next patient</button>
          </div>
        </section>
      )}

      {screen === "staff" && (
        <section className="talk">
          <div className="badge bad"><Hand size={40} /></div>
          <h2 {...local}>{w.staff}</h2>
          <p className="notice">What the patient said</p>
          <div className="tiles">{tiles}</div>
          {facts}
          <div className="actions">
            <button className="primary" onClick={() => begin(true)}><RotateCcw size={20} />Explained, try again</button>
            <button className="soft" onClick={goHome}>Next patient</button>
          </div>
        </section>
      )}
    </main>
  );
}
