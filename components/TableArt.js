import Ball, { Shine } from "./Ball";

const R = 8;
const ROW = R * 1.76;

const triangle = (rows) =>
  Array.from({ length: rows }, (_, row) => Array.from({ length: row + 1 }, (_, j) => [262 + row * ROW, 120 + (j - row / 2) * R * 2.05])).flat();

// Different moments of a game, so products without a photo do not all look the same.
const LAYOUTS = [
  triangle(5),
  [1, 2, 3, 2, 1].flatMap((count, row) => Array.from({ length: count }, (_, j) => [262 + row * ROW, 120 + (j - (count - 1) / 2) * R * 2.05])),
  [[190, 70], [236, 158], [262, 88], [300, 130], [318, 62], [334, 178], [168, 182]],
];
const NUMBERS = [1, 2, 3, 4, 8, 5, 6, 7, 10, 9, 12, 11, 13, 14, 15];
const POCKETS = [[30, 30], [200, 24], [370, 30], [30, 210], [200, 216], [370, 210]];

// A pool table seen from above, in brand colours only.
// Inside a .product-card, hovering makes the cue play a shot (see billiards.css).
export default function TableArt({ label = "Pool table", layout = 0, cloth = "dark", text = "", payBox = false }) {
  const gold = cloth === "gold";
  const mark = gold ? "var(--primary)" : "var(--secondary)";
  const balls = text ? [] : LAYOUTS[layout % LAYOUTS.length];
  return (
    <svg viewBox="0 0 400 240" role="img" aria-label={label} className="table-art">
      <rect x="4" y="4" width="392" height="232" rx="26" fill="var(--primary)" stroke="var(--secondary)" strokeWidth="3" />
      <rect x="11" y="11" width="378" height="218" rx="20" fill="none" stroke="var(--secondary)" strokeOpacity="0.35" />
      <rect x="28" y="28" width="344" height="184" rx="4" fill={gold ? "var(--secondary)" : "var(--cloth)"} />
      <rect x="28" y="28" width="344" height="184" rx="4" fill="none" stroke="black" strokeOpacity="0.3" strokeWidth="6" />
      {!text && (
        <>
          <line x1="112" y1="30" x2="112" y2="210" stroke={mark} strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="262" cy="120" r="2" fill={mark} fillOpacity="0.6" />
        </>
      )}
      {[72, 115, 157, 243, 285, 328].map((x) => (
        <g key={x} fill="var(--secondary)"><circle cx={x} cy="16" r="2.4" /><circle cx={x} cy="224" r="2.4" /></g>
      ))}
      {POCKETS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="12" fill="black" stroke="var(--secondary)" strokeWidth="2" />)}
      {payBox && (
        <g transform="translate(178 190)">
          <rect width="44" height="44" rx="7" fill="var(--primary)" stroke="var(--secondary)" strokeWidth="2.5" />
          <rect x="19" y="8" width="6" height="17" rx="3" fill="var(--secondary)" />
          <rect x="11" y="31" width="22" height="5" rx="2.5" fill="white" />
        </g>
      )}
      {text && (
        <text x="200" y="130" textAnchor="middle" fontSize="28" fontWeight="800" fill={mark} textLength={text.length > 13 ? 280 : undefined} lengthAdjust="spacingAndGlyphs">{text}</text>
      )}
      {balls.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="art-ball" style={{ "--dx": `${((i * 37) % 46) - 8}px`, "--dy": `${(y - 120) * 0.9 + ((i * 29) % 25) - 12}px` }}>
            <Ball n={NUMBERS[i]} r={R} onGold={gold} /><Shine r={R} />
          </g>
        </g>
      ))}
      {!text && (
        <>
          <g transform="translate(112 120)"><g className="art-white"><Ball n={0} r={R} /></g></g>
          <g className="art-cue" strokeLinecap="round">
            <line x1="-30" y1="120" x2="97" y2="120" stroke="white" strokeWidth="4" />
            <line x1="-30" y1="120" x2="34" y2="120" stroke={gold ? "var(--primary)" : "var(--secondary)"} strokeWidth="6" />
          </g>
        </>
      )}
    </svg>
  );
}
