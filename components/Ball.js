// One billiard ball for any SVG, drawn around its own centre (0, 0).
// 0 is the white ball, 8 is the 8-ball, odd numbers are solid and even numbers are striped.
export default function Ball({ n = 8, r = 20, onGold = false }) {
  const colour = onGold ? "var(--primary)" : "var(--secondary)";
  const striped = n !== 8 && n !== 0 && n % 2 === 0;
  const fill = n === 8 ? "var(--primary)" : n === 0 || striped ? "white" : colour;
  const half = r * 0.82;
  const edge = Math.sqrt(r * r - (r * 0.5) ** 2);
  return (
    <g>
      <circle r={r} fill={fill} />
      {striped && (
        <path
          fill={colour}
          d={`M${-edge} ${-r * 0.5} H${edge} A${r} ${r} 0 0 1 ${edge} ${r * 0.5} H${-edge} A${r} ${r} 0 0 1 ${-edge} ${-r * 0.5}Z`}
        />
      )}
      {fill === "white" && <circle r={r - 0.5} fill="none" stroke="var(--ball-edge)" strokeWidth="1" />}
      {n === 8 && !onGold && <circle r={r - 0.75} fill="none" stroke="var(--secondary)" strokeWidth="1.5" />}
      {n > 0 && (
        <>
          <circle r={r * 0.48} fill="white" />
          <text y={r * 0.2} textAnchor="middle" fontSize={r * 0.58} fontWeight="800" fill="var(--primary)">{n}</text>
        </>
      )}
      {n === 0 && <circle cx={half * 0.55} cy={-half * 0.2} r={r * 0.1} fill="var(--secondary)" />}
    </g>
  );
}

// A soft highlight that stays still while the ball underneath it turns.
export function Shine({ r = 20 }) {
  return <ellipse cx={-r * 0.36} cy={-r * 0.46} rx={r * 0.26} ry={r * 0.17} fill="white" fillOpacity="0.65" transform={`rotate(-35 ${-r * 0.36} ${-r * 0.46})`} />;
}
