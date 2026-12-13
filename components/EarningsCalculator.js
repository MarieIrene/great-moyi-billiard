"use client";
import { useState } from "react";
import { formatRWF } from "@/lib/format";
import { useT } from "./Prefs";

export function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map((o) => {
          const option = typeof o === "object" ? o : { value: o, label: String(o) };
          return (
            <label key={option.value}>
              <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function EarningsCalculator() {
  const t = useT();
  const [token, setToken] = useState(200);
  const [games, setGames] = useState(30);
  const [days, setDays] = useState(6);
  const perDay = token * games;
  const perMonth = Math.round((perDay * days * 52) / 12 / 100) * 100;

  return (
    <div className="calc">
      <div className="calc-inputs">
        <label className="range">
          <span>{t("Token value (RWF)")} <b>{formatRWF(token)}</b></span>
          <input type="range" min="100" max="5000" step="100" value={token} onChange={(e) => setToken(Number(e.target.value))} />
        </label>
        <label className="range">
          <span>{t("Games per day")} <b>{games}</b></span>
          <input type="range" min="5" max="120" step="5" value={games} onChange={(e) => setGames(Number(e.target.value))} />
        </label>
        <label className="range">
          <span>{t("Days open per week")} <b>{days}</b></span>
          <input type="range" min="1" max="7" value={days} onChange={(e) => setDays(Number(e.target.value))} />
        </label>
      </div>
      <output className="calc-result">
        <span>{t("Players would pay about")}</span>
        <strong>{formatRWF(perMonth)}</strong>
        <span>{t("per month, or {amount} on each day you open", { amount: formatRWF(perDay) })}</span>
        <small>{t("This is only an estimate, before your costs. Real results depend on your location and customers.")}</small>
      </output>
    </div>
  );
}
