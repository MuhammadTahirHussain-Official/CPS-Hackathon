"use client";

import { useEffect, useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { Bell, CalendarDays, Check, Hand, Minus, Moon, Plus, RotateCcw, Sun, Sunrise, Utensils, Volume2 } from "lucide-react";
import { downloadReminders } from "@/lib/calendar";
import type { Plan } from "@/lib/plan";
import { hush, say } from "@/lib/speech";
import { SLOTS, type Slot, type Topic } from "@/lib/types";
import { DEMO, clearVisits, loadVisits, summarise, type Visit } from "@/lib/visits";
import { WORDS, langOf, linesFor, type Line } from "@/lib/words";

const ICON = { morning: Sunrise, noon: Sun, night: Moon };

export const Pills = ({ n }: { n: number }) => (
  <span className="pills" aria-hidden>{Array.from({ length: Math.min(3, Math.ceil(n)) }, (_, i) => <i key={i} className="pill" />)}</span>
);

export type TileState = "due" | "off" | "blank" | "ok" | "wrong";
export function Tile({ slot, n, label, state, live, onStep }: { slot: Slot; n: number; label: string; state: TileState; live?: boolean; onStep?: (d: number) => void }) {
  const Icon = ICON[slot];
  return (
    <div className={`tile ${slot} ${state} ${live ? "live" : ""}`}>
      <Icon size={26} aria-hidden />
      <span className="tile-label">{label}</span>
      <div className="tile-dose">{state === "blank" ? <span className="q">?</span> : n ? <><Pills n={n} /><b className="num">{n}</b></> : <span className="dash">–</span>}</div>
      {onStep && (
        <div className="step">
          <button aria-label={`Fewer, ${label}`} disabled={!n} onClick={() => onStep(-1)}><Minus size={18} /></button>
          <button aria-label={`More, ${label}`} disabled={n === 3} onClick={() => onStep(1)}><Plus size={18} /></button>
        </div>
      )}
    </div>
  );
}

export function Qr({ url, label }: { url: string; label: string }) {
  const { d, size } = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    const size = q.getModuleCount();
    let d = "";
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { d, size };
  }, [url]);
  return (
    <a className="qr" href={url} target="_blank" rel="noreferrer">
      <svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} shapeRendering="crispEdges" aria-hidden><rect x="-4" y="-4" width={size + 8} height={size + 8} fill="#fff" /><path d={d} fill="#161d3a" /></svg>
      <span>{label}</span>
    </a>
  );
}

/** What the patient sees on their own phone after scanning. */
export function TakeHome({ plan }: { plan: Plan }) {
  const { rx, lang, id } = plan;
  const w = WORDS[lang];
  const key = `sayback-plan-${id}`;
  const [taken, setTaken] = useState<string[]>([]);
  const [line, setLine] = useState<Line | null>(null);
  const now = new Date();
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const due = SLOTS.filter((s) => rx.slots[s] > 0);
  const total = due.length * rx.days;
  const done = Math.min(total, taken.length);

  useEffect(() => {
    try { const t = JSON.parse(localStorage.getItem(key) ?? "[]"); if (Array.isArray(t)) setTaken(t.filter((x) => typeof x === "string")); } catch { /* start fresh */ }
    return hush;
  }, [key]);

  function toggle(s: Slot) {
    const k = `${today}:${s}`;
    const next = taken.includes(k) ? taken.filter((x) => x !== k) : [...taken, k];
    setTaken(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage blocked */ }
  }
  async function hear() {
    const lines = linesFor(rx, lang);
    if (await say(lines.map((l) => l.text), lang, (i) => setLine(lines[i]))) setLine(null);
  }

  return (
    <section className="talk" lang={lang} dir={langOf(lang).rtl ? "rtl" : "ltr"}>
      <h1 className="plan-name" dir="ltr">{rx.medicine} <small>{rx.strength}</small></h1>
      <div className="progress" role="img" aria-label={`${done} / ${total}`}>
        <div className="track"><i style={{ width: `${(done / total) * 100}%` }} /></div>
        <b dir="ltr">{done} / {total}</b>
      </div>
      <h2>{done >= total ? w.complete : w.tapTaken}</h2>
      <div className="tiles">
        {SLOTS.map((s) => {
          const Icon = ICON[s];
          const yes = taken.includes(`${today}:${s}`);
          if (!rx.slots[s]) return <Tile key={s} slot={s} n={0} label={w.slot[s]} state="off" />;
          return (
            <button key={s} className={`tile ${s} ${yes ? "taken" : ""} ${line?.slot === s ? "live" : ""}`} aria-pressed={yes} disabled={!yes && done >= total} onClick={() => toggle(s)}>
              {yes ? <Check size={26} strokeWidth={3} aria-hidden /> : <Icon size={26} aria-hidden />}
              <span className="tile-label">{w.slot[s]}</span>
              <span className="tile-dose"><Pills n={rx.slots[s]} /><b className="num">{rx.slots[s]}</b></span>
            </button>
          );
        })}
      </div>
      <div className="facts">
        {rx.food !== "any" && <span className={`fact ${line?.topic === "food" ? "live" : ""}`}><Utensils size={18} aria-hidden />{w.food[rx.food]}</span>}
        <span className={`fact ${line?.topic === "days" ? "live" : ""}`}><CalendarDays size={18} aria-hidden />{w.days(rx.days)}</span>
      </div>
      <p className="line" aria-live="polite">{line?.text ?? ""}</p>
      <div className="actions">
        <button className="primary" onClick={hear}><Volume2 size={22} />{w.hear}</button>
        <button className="soft" onClick={() => downloadReminders(rx, lang)}><Bell size={20} />{w.remind}</button>
      </div>
    </section>
  );
}

const TOPIC: Record<Topic, string> = { slots: "Dose and time", food: "Food", days: "How many days" };
function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <div className="bars">
      <h3>{title}</h3>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><i style={{ width: `${(v / max) * 82}%` }} /><b>{v}</b></dd></div>)}</dl>
    </div>
  );
}

export function Insights() {
  const [real, setReal] = useState<Visit[]>([]);
  const [demo, setDemo] = useState(false);
  useEffect(() => setReal(loadVisits()), []);
  const s = summarise(demo ? DEMO : real);

  if (!s.total) return (
    <section className="center">
      <h2>No patients yet</h2>
      <button className="soft" onClick={() => setDemo(true)}>See demo data</button>
    </section>
  );
  const parts = [
    { id: "first", label: "First time", n: s.first, icon: <Check size={18} aria-hidden /> },
    { id: "retry", label: "After repeat", n: s.retry, icon: <RotateCcw size={18} aria-hidden /> },
    { id: "staff", label: "Needed staff", n: s.staff, icon: <Hand size={18} aria-hidden /> },
  ];
  return (
    <section className="insights">
      {demo && <p className="demo-tag">Demo data, not real patients</p>}
      <div className="hero-stat"><b>{s.percent}%</b><span>understood first time</span></div>
      <div className="split" aria-hidden>{parts.filter((p) => p.n).map((p) => <i key={p.id} className={p.id} style={{ flexGrow: p.n }} />)}</div>
      <ul className="key">{parts.map((p) => <li key={p.id} className={p.id}><span>{p.icon}</span><b>{p.n}</b>{p.label}</li>)}</ul>
      {s.caught > 0 && <p className="caught"><b>{s.caught}</b> {s.caught === 1 ? "patient" : "patients"} would have left with a mistake</p>}
      {s.topics.length > 0 && <Bars title="What people get wrong" rows={s.topics.map(([k, v]) => [TOPIC[k], v])} />}
      {s.medicines.length > 0 && <Bars title="Most misunderstood" rows={s.medicines} />}
      <div className="actions">
        {demo ? <button className="soft" onClick={() => setDemo(false)}>Show my data</button> : (
          <div className="pair">
            <button className="soft" onClick={() => setDemo(true)}>Demo data</button>
            <button className="soft" onClick={() => { if (confirm("Clear all insights on this device?")) { clearVisits(); setReal([]); } }}>Clear</button>
          </div>
        )}
      </div>
    </section>
  );
}
