"use client";
import { useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { formatDay } from "@/lib/format";
import { useLang, useT } from "./Prefs";

const pad = (n) => String(n).padStart(2, "0");
const DAYS = {
  en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  rw: ["Mbe", "Kab", "Gtu", "Kan", "Gnu", "Gnd", "Cyu"],
};

// Dates are plain YYYY-MM-DD text, so the visitor's own time zone never shifts a day.
export default function Calendar({ value, onChange, min, max, closed = [] }) {
  const t = useT();
  const lang = useLang();
  const [month, setMonth] = useState((value || min).slice(0, 7));
  const [year, mon] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7; // weeks start on Monday
  const move = (by) => setMonth(new Date(Date.UTC(year, mon - 1 + by, 1)).toISOString().slice(0, 7));

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" className="icon-btn" onClick={() => move(-1)} disabled={month <= min.slice(0, 7)} aria-label={t("Previous month")}><FiChevronLeft /></button>
        <b aria-live="polite">{formatDay(`${month}-01`, { month: "long", year: "numeric" }, lang)}</b>
        <button type="button" className="icon-btn" onClick={() => move(1)} disabled={month >= max.slice(0, 7)} aria-label={t("Next month")}><FiChevronRight /></button>
      </div>
      <div className="calendar-grid">
        {DAYS[lang].map((d) => <span key={d} className="calendar-dow" aria-hidden="true">{d}</span>)}
        {Array.from({ length: days }, (_, i) => {
          const date = `${month}-${pad(i + 1)}`;
          return (
            <button
              key={date}
              type="button"
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              disabled={date < min || date > max || closed.includes(date)}
              aria-pressed={value === date}
              aria-label={formatDay(date, { weekday: "long", day: "numeric", month: "long" }, lang)}
              onClick={() => onChange(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
