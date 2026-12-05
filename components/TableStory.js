"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import Ball, { Shine } from "./Ball";
import { useT } from "./Prefs";

// A 3D table that is put together as the visitor scrolls. Each part of the
// table introduces the work the company does on it.
const STEPS = [
  { title: "The frame", text: "We deliver your new table, or move the one you have to a new place.", service: "delivery-moving", link: "Book a delivery or move" },
  { title: "The playing bed", text: "We put the table together and level it, so every ball rolls true.", service: "installation", link: "Book an installation" },
  { title: "The cloth", text: "Torn or tired cloth? We renovate older tables with new cloth, parts and finishes.", service: "renovation", link: "Book a renovation" },
  { title: "The rails and pockets", text: "We repair loose rails, damaged pockets and broken coin systems.", service: "repair", link: "Book a repair" },
  { title: "The first break", text: "Your table is ready. Add cues and chalk, and book maintenance visits to keep it playing well.", service: "maintenance", link: "Book maintenance" },
];

const range = (n) => Array.from({ length: n }, (_, i) => i);
const POCKETS = [[4, 4], [50, 2.5], [96, 4], [4, 52], [50, 53.5], [96, 52]];

// Thin flat slices stacked on top of each other look like one solid block.
// Sizes and heights are in em; the stage sets 1em to 1% of the table's width.
function Slice({ z, children }) {
  return <svg className="slice" viewBox="0 0 100 56" style={{ transform: `translateZ(${z}em)` }}>{children}</svg>;
}

const LEGS = [[7, 7], [85, 7], [7, 41], [85, 41]];
const RAILS = "M4 0 H96 a4 4 0 0 1 4 4 V52 a4 4 0 0 1 -4 4 H4 a4 4 0 0 1 -4 -4 V4 a4 4 0 0 1 4 -4Z M6 6 V50 H94 V6Z";
const RACK = range(4).flatMap((row) => range(row + 1).map((j) => [64 + row * 3.5, 28 + (j - row / 2) * 4.1]));
const NUMBERS = [1, 2, 3, 4, 8, 5, 6, 7, 10, 9];

const LAYERS = [
  <>
    {range(27).map((i) => (
      <Slice key={`leg${i}`} z={-22 + i * 0.82}>
        {LEGS.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" fill={i < 3 ? "var(--secondary)" : "var(--wood-2)"} />)}
      </Slice>
    ))}
    {range(8).map((i) => (
      <Slice key={`frame${i}`} z={i}>
        <rect x="2" y="2" width="96" height="52" rx="3" fill={i === 7 ? "var(--wood-2)" : "var(--wood)"} stroke="var(--secondary)" strokeWidth={i === 0 || i === 7 ? 0.7 : 0.2} />
      </Slice>
    ))}
  </>,
  <>
    {range(3).map((i) => (
      <Slice key={i} z={8 + i * 0.5}><rect x="4" y="4" width="92" height="48" rx="1" fill={i === 2 ? "white" : "var(--ball-edge)"} /></Slice>
    ))}
  </>,
  <Slice key="cloth" z={10}>
    <rect x="3" y="3" width="94" height="50" rx="1" fill="var(--secondary)" />
    <line x1="27" y1="5" x2="27" y2="51" stroke="var(--ink)" strokeWidth="0.35" strokeOpacity="0.6" />
    <circle cx="64" cy="28" r="0.6" fill="var(--ink)" />
  </Slice>,
  <>
    {range(5).map((i) => (
      <Slice key={i} z={10.2 + i * 0.6}>
        <path d={RAILS} fillRule="evenodd" fill="var(--ink)" stroke="var(--secondary)" strokeWidth={i === 4 ? 0.7 : 0.25} />
        {POCKETS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill="black" stroke="var(--secondary)" strokeWidth={i === 4 ? 0.6 : 0} />)}
        {i === 4 && [16, 27, 38, 62, 73, 84].map((x) => <g key={x} fill="var(--secondary)"><circle cx={x} cy="3" r="0.6" /><circle cx={x} cy="53" r="0.6" /></g>)}
      </Slice>
    ))}
  </>,
  <>
    {[[27, 28], ...RACK].map(([x, y], i) => (
      <svg key={i} className="story-ball" viewBox="-20 -20 40 40" style={{ left: `${x}em`, top: `${y}em` }}>
        <Ball n={i ? NUMBERS[i - 1] : 0} r={20} onGold /><Shine r={20} />
      </svg>
    ))}
  </>,
];

export default function TableStory() {
  const t = useT();
  const list = useRef(null);
  const table = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    // Without motion, the finished table is simply shown.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      let current = 0;
      [...list.current.children].forEach((step, i) => {
        // Each part lands when its text reaches the middle of the screen.
        const progress = Math.min(1, Math.max(0, (height * 0.95 - step.getBoundingClientRect().top) / (height * 0.45)));
        table.current.style.setProperty(`--part-${i}`, i === 0 ? 1 : progress);
        if (progress > 0.75) current = i;
      });
      setActive(current);
    };
    const request = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  return (
    <section className="story">
      <div className="container">
        <h2>{t("We know every part of a pool table")}</h2>
        <div className="story-grid">
          <div className="story-stage" aria-hidden="true">
            <div className="story-table" ref={table}>
              {LAYERS.map((layer, i) => <div key={i} className="layer" style={{ "--in": `var(--part-${i}, 1)` }}>{layer}</div>)}
            </div>
          </div>
          <ol className="story-steps" ref={list}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={active === i ? "active" : ""}>
                <div>
                  <h3>{t(s.title)}</h3>
                  <p>{t(s.text)}</p>
                  <Link href={`/book?service=${s.service}`} className="link">{t(s.link)} <FiArrowRight /></Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="actions"><Link href="/services" className="btn btn-gold">{t("See all services")}</Link></div>
      </div>
    </section>
  );
}
