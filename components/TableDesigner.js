"use client";
import { useState } from "react";
import TableArt from "./TableArt";
import ContactFields from "./ContactFields";
import { Choice } from "./EarningsCalculator";
import { send } from "@/lib/client";
import { bySize } from "@/lib/format";

const ANY = "Help me choose";
const SYSTEMS = ["No payment system", "Coins", "Mobile Money"];
const CLOTHS = [{ value: "dark", label: "Dark" }, { value: "gold", label: "Gold" }, { value: "other", label: "Another colour" }];

export default function TableDesigner({ tables, initialCloth, initialName }) {
  const allSizes = [...new Set(tables.flatMap((t) => t.sizes || []))].sort(bySize);
  const [model, setModel] = useState(ANY);
  const [size, setSize] = useState(allSizes[0] || "");
  const [cloth, setCloth] = useState(initialCloth);
  const [otherColour, setOtherColour] = useState("");
  const [system, setSystem] = useState(SYSTEMS[0]);
  const [token, setToken] = useState(200);
  const [logo, setLogo] = useState(initialName);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  const sizes = tables.find((t) => t.name === model)?.sizes || allSizes;

  function chooseModel(next) {
    setModel(next);
    const options = tables.find((t) => t.name === next)?.sizes || allSizes;
    if (!options.includes(size)) setSize(options[0] || "");
  }

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setError("");
    try {
      await send("/api/messages", {
        ...form,
        type: "quote",
        design: {
          model, size, system, logo,
          felt: cloth === "other" ? otherColour || "Another colour" : CLOTHS.find((c) => c.value === cloth).label,
          token: system === SYSTEMS[0] ? "" : `${token} RWF`,
        },
      });
      setState("sent");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  return (
    <div className="designer">
      <div className="designer-preview">
        <TableArt cloth={cloth} text={logo} payBox={system !== SYSTEMS[0]} label="Preview of your table" />
        <p>{[model === ANY ? "Pool table" : model, size, system].filter(Boolean).join(", ")}</p>
        <small>This drawing is only a guide. We will confirm which colours and options are available.</small>
      </div>
      <div className="form">
        <label>Model
          <select value={model} onChange={(e) => chooseModel(e.target.value)}>
            <option>{ANY}</option>
            {tables.map((t) => <option key={t.id}>{t.name}</option>)}
          </select>
        </label>
        {sizes.length > 0 && <Choice legend="Size" name="size" options={sizes} value={size} onChange={setSize} />}
        <Choice legend="Cloth colour" name="cloth" options={CLOTHS} value={cloth} onChange={setCloth} />
        {cloth === "other" && (
          <label>Which colour would you like?<input value={otherColour} onChange={(e) => setOtherColour(e.target.value)} maxLength={40} /></label>
        )}
        <Choice legend="How will players pay?" name="system" options={SYSTEMS} value={system} onChange={setSystem} />
        {system !== SYSTEMS[0] && <Choice legend="Token value (RWF)" name="token" options={[100, 200, 300]} value={token} onChange={setToken} />}
        <label>Name or logo text (optional)<input value={logo} onChange={(e) => setLogo(e.target.value)} maxLength={18} placeholder="Your business name" /></label>

        {state === "sent" ? (
          <p className="notice notice-ok" role="status"><b>Your design has been sent.</b> Our team will contact you with the price.</p>
        ) : (
          <form className="form designer-send" onSubmit={onSubmit}>
            <h2>Get a price for this table</h2>
            <ContactFields email={false} />
            <label>Delivery area (optional)<input name="location" maxLength={200} /></label>
            <label>Anything else? (optional)<textarea name="message" rows={2} maxLength={1500} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn btn-gold" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Ask for a price"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
