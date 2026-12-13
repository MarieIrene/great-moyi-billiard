import Image from "next/image";
import Ball, { Shine } from "./Ball";
import TableArt from "./TableArt";

// Simple drawings, in brand colours, for products that do not have a photo yet.
function drawingFor({ id = "", category }) {
  if (category === "tables") return "table";
  if (/cue|zankoni|stick/.test(id)) return "cues";
  if (/chalk/.test(id)) return "chalk";
  if (/ingufuri|lock/.test(id)) return "lock";
  if (/coin|token/.test(id)) return "coins";
  if (category === "machines") return "phone";
  return "balls";
}

const GOLD = "var(--secondary)";
const DARK = "var(--ink)";

const DRAWINGS = {
  cues: (
    <g strokeLinecap="round">
      <path d="M70 205 L320 45" stroke="var(--cue)" strokeWidth="8" />
      <path d="M70 205 L150 154" stroke={GOLD} strokeWidth="13" />
      <path d="M110 215 L350 75" stroke={GOLD} strokeWidth="8" />
      <path d="M110 215 L187 170" stroke="var(--cue)" strokeWidth="13" />
      <g transform="translate(300 185)"><Ball n={8} r={27} /><Shine r={27} /></g>
    </g>
  ),
  chalk: (
    <g stroke={DARK} strokeWidth="2" strokeLinejoin="round">
      <path d="M140 95 L200 68 L260 95 L200 124Z" fill="var(--gold-light)" />
      <path d="M140 95 L200 124 V190 L140 160Z" fill={GOLD} />
      <path d="M260 95 L200 124 V190 L260 160Z" fill={GOLD} />
      <path d="M260 95 L200 124 V190 L260 160Z" fill="black" fillOpacity="0.18" />
      <ellipse cx="200" cy="95" rx="24" ry="11" fill={DARK} />
    </g>
  ),
  lock: (
    <g>
      <path d="M160 115 V88 a40 40 0 0 1 80 0 V115" fill="none" stroke="var(--faint)" strokeWidth="15" />
      <rect x="138" y="110" width="124" height="92" rx="14" fill={GOLD} />
      <circle cx="200" cy="147" r="12" fill={DARK} /><rect x="195" y="150" width="10" height="28" rx="4" fill={DARK} />
    </g>
  ),
  coins: (
    <g>
      <rect x="95" y="45" width="120" height="155" rx="14" fill={DARK} stroke={GOLD} strokeWidth="3" />
      <rect x="148" y="75" width="14" height="46" rx="7" fill="black" stroke={GOLD} strokeWidth="2" />
      <rect x="120" y="150" width="70" height="26" rx="6" fill="black" stroke={GOLD} strokeOpacity="0.5" />
      {[0, 1, 2].map((n) => <ellipse key={n} cx="275" cy={180 - n * 21} rx="38" ry="15" fill={GOLD} stroke={DARK} strokeWidth="3" />)}
    </g>
  ),
  phone: (
    <g>
      <rect x="85" y="85" width="120" height="115" rx="14" fill={DARK} stroke={GOLD} strokeWidth="3" />
      <rect x="103" y="103" width="84" height="44" rx="6" fill={GOLD} />
      {[0, 1, 2].map((n) => <circle key={n} cx={120 + n * 25} cy="172" r="7" fill="white" />)}
      <rect x="235" y="50" width="76" height="150" rx="14" fill={GOLD} />
      <rect x="243" y="64" width="60" height="118" rx="5" fill={DARK} />
      <path d="M258 122 l11 12 22 -25" fill="none" stroke={GOLD} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M205 62 a28 28 0 0 0 -40 0 M195 72 a14 14 0 0 0 -20 0" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" />
    </g>
  ),
  balls: (
    <g>
      {[[160, 150, 1], [240, 150, 8], [200, 81, 10]].map(([x, y, n]) => (
        <g key={n} transform={`translate(${x} ${y})`}><Ball n={n} r={39} /><Shine r={39} /></g>
      ))}
    </g>
  ),
};

// Photos are resized for each screen and sent as small modern images (next/image).
export default function ProductArt({ product, sizes = "(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 360px", priority = false }) {
  if (product.image) {
    return <Image src={product.image} alt={product.name} className="product-photo" width={900} height={675} sizes={sizes} priority={priority} />;
  }
  const kind = drawingFor(product);
  const label = `Drawing of ${product.name}`;
  if (kind === "table") {
    // The same product always gets the same drawing.
    const seed = [...(product.id || "")].reduce((sum, c) => sum + c.charCodeAt(0), 0);
    return <TableArt label={label} layout={seed % 3} cloth={seed % 2 ? "gold" : "dark"} payBox={/smart/.test(product.id)} />;
  }
  return <svg viewBox="0 0 400 240" role="img" aria-label={label}>{DRAWINGS[kind]}</svg>;
}
