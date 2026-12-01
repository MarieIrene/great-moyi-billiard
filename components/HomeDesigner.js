"use client";
import { useState } from "react";
import Link from "next/link";
import TableArt from "./TableArt";
import { Choice } from "./EarningsCalculator";

export default function HomeDesigner() {
  const [name, setName] = useState("YOUR NAME");
  const [cloth, setCloth] = useState("gold");
  return (
    <div className="home-designer">
      <TableArt text={name} cloth={cloth} label={`Preview of a table with the text ${name}`} />
      <div className="form">
        <div>
          <h2>Put your name on the table</h2>
          <p>Type your business name and see it on the cloth. Then choose the size and how players pay, and ask us for a price.</p>
        </div>
        <label>Your business name<input value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} maxLength={18} /></label>
        <Choice legend="Preview" name="home-cloth" options={[{ value: "gold", label: "Gold" }, { value: "dark", label: "Dark" }]} value={cloth} onChange={setCloth} />
        <Link href={`/customize?${new URLSearchParams({ cloth, name: name === "YOUR NAME" ? "" : name })}`} className="btn btn-ink">Continue my design</Link>
      </div>
    </div>
  );
}
