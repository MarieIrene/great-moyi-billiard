"use client";
import { useState } from "react";
import Ball, { Shine } from "./Ball";

// Short side-on scenes that play once when a page opens and again on hover.
// The balls stand on the gold line at y = 150. The movement is in billiards.css.
function Rolling({ x, y = 130, n, className = "", style }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`move ${className}`} style={style}>
        <g className="spin"><Ball n={n} /></g>
        <Shine />
      </g>
    </g>
  );
}

const Cue = () => (
  <g className="scene-cue" strokeLinecap="round">
    <line x1="-190" y1="130" x2="84" y2="130" stroke="var(--cue)" strokeWidth="6" />
    <line x1="-190" y1="130" x2="-40" y2="130" stroke="var(--secondary)" strokeWidth="10" />
  </g>
);

const SCENES = {
  break: (
    <>
      <Cue />
      <Rolling x={110} n={0} className="break-white" />
      <Rolling x={290} n={1} />
      <Rolling x={330} n={8} />
      <Rolling x={370} n={10} className="break-last" />
    </>
  ),
  pot: (
    <>
      <clipPath id="above-table"><rect x="-50" y="-100" width="600" height="250" /></clipPath>
      <ellipse cx="400" cy="150" rx="33" ry="8" fill="var(--primary)" stroke="var(--secondary)" strokeWidth="2.5" />
      <Cue />
      <Rolling x={110} n={0} className="pot-white" />
      <g clipPath="url(#above-table)"><Rolling x={270} n={8} className="pot-eight" /></g>
    </>
  ),
  rack: (
    <>
      <Rolling x={80} n={0} className="rack-white" />
      {[[230, 130, 1], [270, 130, 2], [310, 130, 3], [250, 95.4, 4], [290, 95.4, 5], [270, 60.8, 8]].map(([x, y, n], i) => (
        <g key={n} transform={`translate(${x} ${y})`}>
          <g className="rack-ball" style={{ animationDelay: `${0.15 + i * 0.16}s` }}><Ball n={n} /><Shine /></g>
        </g>
      ))}
    </>
  ),
  chalk: (
    <>
      <Rolling x={120} n={0} className="rack-white" />
      <Rolling x={345} n={8} className="chalk-eight" />
      <g strokeLinecap="round">
        <line x1="235" y1="150" x2="235" y2="52" stroke="var(--cue)" strokeWidth="8" />
        <line x1="235" y1="150" x2="235" y2="112" stroke="var(--secondary)" strokeWidth="12" />
      </g>
      {[-30, -18, 18, 30].map((x, i) => <circle key={x} className="dust" cx={235 + x} cy={58 + (i % 2) * 8} r="2.5" fill="var(--secondary)" />)}
      <g transform="translate(235 38)">
        <g className="chalk-cube">
          <rect x="-17" y="-14" width="34" height="29" rx="4" fill="var(--secondary)" />
          <rect x="-17" y="-14" width="34" height="8" rx="4" fill="var(--gold-light)" />
        </g>
      </g>
    </>
  ),
};

export default function BilliardScene({ scene = "break" }) {
  const [play, setPlay] = useState(0);
  const [done, setDone] = useState(false);

  function replay() {
    if (!done) return;
    setDone(false);
    setPlay((n) => n + 1);
  }

  return (
    <div className="scene" aria-hidden="true" onPointerEnter={replay}>
      <svg key={play} viewBox="0 0 460 152" className={`scene-${scene}`}>
        {SCENES[scene]}
        {/* An invisible timer: it ends after the longest movement. */}
        <g className="scene-timer" onAnimationEnd={(e) => { e.stopPropagation(); setDone(true); }} />
      </svg>
    </div>
  );
}
