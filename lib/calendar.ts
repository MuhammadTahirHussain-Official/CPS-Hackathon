import { SLOTS, type Lang, type Rx } from "./types";
import { WORDS } from "./words";

const HOUR = { morning: 8, noon: 14, night: 20 };

export function downloadReminders(rx: Rx, lang: Lang) {
  const w = WORDS[lang];
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const clean = (s: string) => s.replace(/[\\;,\r\n]/g, " ");
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const events = SLOTS.filter((s) => rx.slots[s] > 0).flatMap((s) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), HOUR[s]);
    if (d < now) d.setDate(d.getDate() + 1);
    return [
      "BEGIN:VEVENT", `UID:${s}-${stamp}@sayback`, `DTSTAMP:${stamp}`,
      `DTSTART:${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(HOUR[s])}0000`, "DURATION:PT10M",
      `RRULE:FREQ=DAILY;COUNT=${rx.days}`,
      `SUMMARY:${clean(rx.medicine)} ${clean(rx.strength)} × ${rx.slots[s]}`, `DESCRIPTION:${w.food[rx.food]}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Medicine", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
    ];
  });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SayBack//EN", ...events, "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "medicine-reminders.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
