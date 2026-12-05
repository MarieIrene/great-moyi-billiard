"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiPause, FiPlay, FiRefreshCw } from "react-icons/fi";
import { useT } from "./Prefs";
import { CHAMPAGNE, GOLD_DARK, GOLD_LIGHT, PRIMARY, SECONDARY } from "@/lib/site";

// A small playable pool table. It plays by itself until the visitor takes over.
// Everything is measured in table units (1000 × 560) and scaled to the screen,
// so it plays the same on a phone and on a laptop.
const W = 1000;
const H = 560;
const RAIL = 46;
const R = 17;
const MAX_PULL = 190;
const MAX_SPEED = 1900;
const STEP = 1 / 240;
const STRIKE_MS = 90;
const FLASH_MS = 550;
const POCKETS = [
  [RAIL, RAIL], [W / 2, RAIL - 8], [W - RAIL, RAIL],
  [RAIL, H - RAIL], [W / 2, H - RAIL + 8], [W - RAIL, H - RAIL],
];
const POCKET_R = 31;
const START = { x: 270, y: H / 2 };
const MIN = RAIL + R;

function rack() {
  const order = [1, 2, 3, 4, 8, 5, 6, 7, 10, 9];
  const balls = [{ n: 0, ...START, vx: 0, vy: 0 }];
  let k = 0;
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j <= row; j++) {
      balls.push({ n: order[k++], x: 690 + row * R * 1.76, y: H / 2 + (j - row / 2) * (R * 2 + 0.6), vx: 0, vy: 0 });
    }
  }
  return balls;
}

const newGame = () => ({ balls: rack(), aim: null, frame: 0, last: 0, left: 0, foul: false, striking: false, flashes: [], shots: 0 });
const isMoving = (balls) => balls.some((b) => b.vx || b.vy);
const isBusy = (g) => g.striking || isMoving(g.balls);

// Moves every ball one small step. Returns the balls that dropped, with their pocket.
function simulate(balls) {
  const dropped = [];
  for (const b of balls) {
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed) {
      const slower = Math.max(0, speed - (90 + speed * 0.42) * STEP);
      const k = slower < 4 ? 0 : slower / speed;
      b.vx *= k;
      b.vy *= k;
    }
    const pocket = POCKETS.find(([x, y]) => Math.hypot(b.x - x, b.y - y) < POCKET_R);
    if (pocket) {
      dropped.push({ n: b.n, pocket });
      continue;
    }
    if (b.x < MIN) { b.x = MIN; b.vx = Math.abs(b.vx) * 0.8; }
    if (b.x > W - MIN) { b.x = W - MIN; b.vx = -Math.abs(b.vx) * 0.8; }
    if (b.y < MIN) { b.y = MIN; b.vy = Math.abs(b.vy) * 0.8; }
    if (b.y > H - MIN) { b.y = H - MIN; b.vy = -Math.abs(b.vy) * 0.8; }
  }
  const live = balls.filter((b) => !dropped.some((d) => d.n === b.n));
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      if (dist >= R * 2) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (R * 2 - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const push = ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.97;
      if (push > 0) {
        a.vx -= push * nx; a.vy -= push * ny;
        b.vx += push * nx; b.vy += push * ny;
      }
    }
  }
  return dropped;
}

// True when no other ball is in the way between two points.
function clearPath(balls, from, to, ignore) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const ux = (to.x - from.x) / length;
  const uy = (to.y - from.y) / length;
  return !balls.some((b) => {
    if (ignore.includes(b)) return false;
    const along = (b.x - from.x) * ux + (b.y - from.y) * uy;
    return along > 0 && along < length && Math.abs((b.x - from.x) * uy - (b.y - from.y) * ux) < R * 2;
  });
}

// Picks the easiest pot for the demo, or hits the nearest ball if there is none.
function chooseShot(g) {
  const cue = g.balls.find((b) => b.n === 0);
  const targets = g.balls.filter((b) => b !== cue);
  const aimAt = (p, power) => {
    const d = Math.hypot(p.x - cue.x, p.y - cue.y) || 1;
    return { ux: (p.x - cue.x) / d, uy: (p.y - cue.y) / d, power };
  };
  if (g.shots === 0) return aimAt({ x: targets[0].x, y: targets[0].y + 5 }, 1);

  let best = null;
  for (const ball of targets) {
    for (const [px, py] of POCKETS) {
      const toPocket = Math.hypot(px - ball.x, py - ball.y) || 1;
      const ux = (px - ball.x) / toPocket;
      const uy = (py - ball.y) / toPocket;
      // Where the white ball must be when it touches the target
      const ghost = { x: ball.x - ux * R * 2, y: ball.y - uy * R * 2 };
      if (ghost.x < MIN || ghost.x > W - MIN || ghost.y < MIN || ghost.y > H - MIN) continue;
      const shot = aimAt(ghost, 0);
      const straight = shot.ux * ux + shot.uy * uy; // 1 is a straight shot
      if (straight < 0.35) continue;
      if (!clearPath(g.balls, cue, ghost, [cue, ball]) || !clearPath(g.balls, ball, { x: px, y: py }, [cue, ball])) continue;
      const distance = Math.hypot(ghost.x - cue.x, ghost.y - cue.y) + toPocket;
      const score = straight * 900 - distance;
      if (!best || score > best.score) best = { ...shot, score, power: Math.min(0.85, 0.28 + distance / 1500 / straight) };
    }
  }
  if (best) return best;
  const nearest = targets.reduce((a, b) => (Math.hypot(a.x - cue.x, a.y - cue.y) < Math.hypot(b.x - cue.x, b.y - cue.y) ? a : b));
  return aimAt(nearest, 0.6);
}

function circle(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function drawBall(c, b) {
  circle(c, b.x + 4, b.y + 6, R, "rgba(0,0,0,.4)");
  const striped = b.n && b.n !== 8 && b.n % 2 === 0;
  circle(c, b.x, b.y, R, b.n === 8 ? PRIMARY : b.n === 0 || striped ? "white" : SECONDARY);
  if (striped) {
    c.save();
    c.beginPath();
    c.arc(b.x, b.y, R, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = SECONDARY;
    c.fillRect(b.x - R, b.y - 9, R * 2, 18);
    c.restore();
  }
  if (b.n === 8) {
    c.strokeStyle = SECONDARY;
    c.lineWidth = 1.5;
    c.stroke();
  }
  if (b.n) {
    circle(c, b.x, b.y, 8.5, "white");
    c.fillStyle = PRIMARY;
    c.font = "bold 11px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(String(b.n), b.x, b.y + 0.5);
  }
  circle(c, b.x - 6, b.y - 7, 3.2, "rgba(255,255,255,.7)");
}

function drawTable(c, logo) {
  c.clearRect(0, 0, W, H);
  // Gold rails, like the logo's metal finish
  const rail = c.createLinearGradient(0, 0, W, H);
  rail.addColorStop(0, GOLD_LIGHT);
  rail.addColorStop(0.35, CHAMPAGNE);
  rail.addColorStop(0.7, SECONDARY);
  rail.addColorStop(1, GOLD_DARK);
  c.fillStyle = rail;
  c.strokeStyle = GOLD_DARK;
  c.lineWidth = 5;
  c.beginPath();
  c.roundRect(3, 3, W - 6, H - 6, 34);
  c.fill();
  c.stroke();
  // The cloth is the primary colour, lit by the lamp above it.
  c.fillStyle = "black";
  c.fillRect(RAIL - 12, RAIL - 12, W - RAIL * 2 + 24, H - RAIL * 2 + 24);
  c.fillStyle = PRIMARY;
  c.fillRect(RAIL, RAIL, W - RAIL * 2, H - RAIL * 2);
  const light = c.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 600);
  light.addColorStop(0, "rgba(255,255,255,.2)");
  light.addColorStop(1, "rgba(255,255,255,.04)");
  c.fillStyle = light;
  c.fillRect(RAIL, RAIL, W - RAIL * 2, H - RAIL * 2);

  c.globalAlpha = 0.5;
  c.strokeStyle = SECONDARY;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(START.x, RAIL);
  c.lineTo(START.x, H - RAIL);
  c.stroke();
  // The company logo, printed on the cloth
  c.globalAlpha = 0.85;
  if (logo?.complete && logo.naturalWidth) {
    const height = 270;
    const width = (height * logo.naturalWidth) / logo.naturalHeight;
    c.drawImage(logo, 480 - width / 2, H / 2 - height / 2, width, height);
  }
  c.globalAlpha = 1;
  for (const x of [160, 273, 387, 613, 727, 840]) {
    circle(c, x, 19, 4.5, PRIMARY);
    circle(c, x, H - 19, 4.5, PRIMARY);
  }
  for (const [x, y] of POCKETS) {
    circle(c, x, y, POCKET_R, GOLD_DARK);
    circle(c, x, y, POCKET_R - 3, "black");
  }
}

// Where the aiming line first meets a ball or a cushion.
function aimEnd(balls, cue, ux, uy) {
  const xWall = ux > 0 ? (W - MIN - cue.x) / ux : ux < 0 ? (MIN - cue.x) / ux : Infinity;
  const yWall = uy > 0 ? (H - MIN - cue.y) / uy : uy < 0 ? (MIN - cue.y) / uy : Infinity;
  let best = Math.max(0, Math.min(xWall, yWall));
  for (const b of balls) {
    if (b === cue) continue;
    const along = (b.x - cue.x) * ux + (b.y - cue.y) * uy;
    const aside = Math.abs((b.x - cue.x) * uy - (b.y - cue.y) * ux);
    if (along > 0 && aside < R * 2) best = Math.min(best, along - Math.sqrt(R * R * 4 - aside * aside));
  }
  return { x: cue.x + ux * best, y: cue.y + uy * best };
}

function drawAim(c, balls, cue, { ux, uy, power }) {
  const end = aimEnd(balls, cue, ux, uy);
  c.strokeStyle = "rgba(255,255,255,.75)";
  c.lineWidth = 2.5;
  c.setLineDash([9, 9]);
  c.beginPath();
  c.moveTo(cue.x, cue.y);
  c.lineTo(end.x, end.y);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.arc(end.x, end.y, R, 0, Math.PI * 2);
  c.stroke();

  const gap = R + 4 + power * 95;
  const at = (d) => [cue.x - ux * d, cue.y - uy * d];
  c.lineCap = "round";
  for (const [from, to, colour, width] of [
    [gap, gap + 440, "white", 8],
    [gap + 230, gap + 440, SECONDARY, 13],
    [gap, gap + 6, SECONDARY, 8],
  ]) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(...at(from));
    c.lineTo(...at(to));
    c.stroke();
  }
}

// A gold ring spreads out from the pocket when a ball drops.
function drawFlash(c, { pocket, at }, time) {
  const t = Math.min(1, Math.max(0, (time - at) / FLASH_MS));
  c.globalAlpha = 1 - t;
  c.strokeStyle = SECONDARY;
  c.lineWidth = 8 * (1 - t) + 1;
  c.beginPath();
  c.arc(pocket[0], pocket[1], POCKET_R + t * 55, 0, Math.PI * 2);
  c.stroke();
  c.globalAlpha = 1;
}

export default function HeroTable() {
  const t = useT();
  const canvasRef = useRef(null);
  const logoRef = useRef(null);
  const game = useRef(null);
  const [demo, setDemo] = useState(false);
  const [potted, setPotted] = useState(0);
  const [note, setNote] = useState(null);

  const draw = useCallback((time = performance.now()) => {
    const canvas = canvasRef.current;
    const g = game.current;
    if (!canvas || !g) return;
    const c = canvas.getContext("2d");
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    drawTable(c, logoRef.current);
    g.flashes.forEach((f) => drawFlash(c, f, time));
    g.balls.forEach((b) => drawBall(c, b));
    const cue = g.balls.find((b) => b.n === 0);
    if (g.aim && cue) drawAim(c, g.balls, cue, g.aim);
  }, []);

  // Runs while something moves, then stops by itself.
  const run = useCallback(() => {
    const g = game.current;
    if (g.frame) return;
    g.last = performance.now();
    g.left = 0;
    const tick = (time) => {
      g.left += Math.max(0, Math.min(0.05, (time - g.last) / 1000));
      g.last = time;
      while (g.left >= STEP) {
        g.left -= STEP;
        const dropped = simulate(g.balls);
        if (!dropped.length) continue;
        g.balls = g.balls.filter((b) => !dropped.some((d) => d.n === b.n));
        g.foul ||= dropped.some((d) => d.n === 0);
        g.flashes.push(...dropped.map((d) => ({ pocket: d.pocket, at: time })));
        const numbers = dropped.map((d) => d.n).filter(Boolean);
        if (numbers.length) {
          setPotted((p) => p + numbers.length);
          setNote({ text: "Potted: {n}", vars: { n: numbers.join(", ") } });
        }
      }
      g.flashes = g.flashes.filter((f) => time - f.at < FLASH_MS);
      const moving = isMoving(g.balls);
      if (!moving && g.foul) {
        g.foul = false;
        const spot = { ...START };
        while (g.balls.some((b) => Math.hypot(b.x - spot.x, b.y - spot.y) < R * 2 + 2) && spot.y < H - RAIL - R * 3) spot.y += R;
        g.balls.unshift({ n: 0, ...spot, vx: 0, vy: 0 });
        setNote({ text: "The white ball dropped. It is back on the line." });
      }
      if (!moving && g.balls.length === 1) setNote({ text: "Table cleared. Well played!" });
      g.frame = moving || g.flashes.length ? requestAnimationFrame(tick) : 0;
      draw(time);
    };
    g.frame = requestAnimationFrame(tick);
  }, [draw]);

  // The cue moves forward first, then the white ball leaves.
  const shoot = useCallback(() => {
    const g = game.current;
    const aim = g.aim;
    if (!aim || aim.power <= 0.04 || g.striking) {
      if (!g.striking) g.aim = null;
      return draw();
    }
    g.striking = true;
    setNote(null);
    const start = performance.now();
    const strike = (time) => {
      if (game.current !== g) return; // a new rack was started meanwhile
      const t = Math.min(1, Math.max(0, (time - start) / STRIKE_MS));
      g.aim = { ...aim, power: aim.power * (1 - t) };
      if (t < 1) {
        draw(time);
        requestAnimationFrame(strike);
        return;
      }
      const cue = g.balls.find((b) => b.n === 0);
      g.striking = false;
      g.aim = null;
      g.shots += 1;
      cue.vx = aim.ux * aim.power * MAX_SPEED;
      cue.vy = aim.uy * aim.power * MAX_SPEED;
      run();
    };
    requestAnimationFrame(strike);
  }, [draw, run]);

  const reset = useCallback(() => {
    cancelAnimationFrame(game.current?.frame);
    game.current = newGame();
    setPotted(0);
    setNote(null);
    draw();
  }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    game.current = newGame();
    const logo = new Image();
    logo.onload = () => draw();
    logo.src = "/logo-on-dark.webp"; // the gold-and-white version reads best on the dark cloth
    logoRef.current = logo;
    setDemo(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const resize = () => {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round((canvas.clientWidth * scale * H) / W);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const point = (e) => {
      const box = canvas.getBoundingClientRect();
      return { x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H };
    };
    const canStart = (p, touch) => {
      const g = game.current;
      const cue = g.balls.find((b) => b.n === 0);
      // On phones only a touch near the white ball aims, so the page still scrolls.
      return cue && !isBusy(g) && (!touch || Math.hypot(cue.x - p.x, cue.y - p.y) < 110);
    };
    let from = null;

    const down = (e) => {
      const p = point(e);
      if (e.button !== 0) return;
      if (e.pointerType !== "touch") setDemo(false);
      if (!canStart(p, e.pointerType === "touch")) return;
      setDemo(false);
      game.current.aim = null;
      from = p;
      canvas.setPointerCapture(e.pointerId);
      draw();
    };
    const move = (e) => {
      if (!from) return;
      const p = point(e);
      const dx = from.x - p.x;
      const dy = from.y - p.y;
      const pull = Math.hypot(dx, dy);
      game.current.aim = pull > 6 ? { ux: dx / pull, uy: dy / pull, power: Math.min(1, pull / MAX_PULL) } : null;
      draw();
    };
    const up = () => {
      if (!from) return;
      from = null;
      shoot();
    };
    const cancel = () => {
      if (!from) return;
      from = null;
      game.current.aim = null;
      draw();
    };
    const touchStart = (e) => {
      if (e.touches.length === 1 && canStart(point(e.touches[0]), true)) e.preventDefault();
    };

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancel);
    canvas.addEventListener("touchstart", touchStart, { passive: false });
    return () => {
      observer.disconnect();
      logo.onload = null;
      cancelAnimationFrame(game.current.frame);
      game.current = null;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("touchstart", touchStart);
    };
  }, [draw, shoot]);

  // Demo: waits for the balls to rest, lines up a shot and plays it.
  // It only runs while the table is on screen.
  useEffect(() => {
    if (!demo) return;
    let timer = 0;
    let frame = 0;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    }, { threshold: 0.3 });
    observer.observe(canvasRef.current);

    const next = () => {
      const g = game.current;
      if (!visible || document.hidden || isBusy(g) || g.frame) {
        timer = setTimeout(next, 400);
        return;
      }
      if (g.balls.length <= 3) {
        reset();
        timer = setTimeout(next, 900);
        return;
      }
      const shot = chooseShot(g);
      const start = performance.now();
      const pull = (time) => {
        if (game.current !== g) {
          timer = setTimeout(next, 900);
          return;
        }
        const t = Math.min(1, Math.max(0, (time - start) / 1000));
        g.aim = { ...shot, power: shot.power * (1 - (1 - t) ** 2) };
        draw(time);
        if (t < 1) {
          frame = requestAnimationFrame(pull);
        } else {
          frame = 0;
          shoot();
          timer = setTimeout(next, 900);
        }
      };
      frame = requestAnimationFrame(pull);
    };
    timer = setTimeout(next, 1200);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
      if (frame) {
        cancelAnimationFrame(frame);
        if (game.current && !game.current.striking) game.current.aim = null;
        draw();
      }
    };
  }, [demo, draw, reset, shoot]);

  function onKeyDown(e) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Enter"].includes(e.key)) return;
    e.preventDefault();
    const g = game.current;
    if (demo) return setDemo(false); // the first key press takes over from the demo
    if (isBusy(g)) return;
    const aim = g.aim || { ux: 1, uy: 0, power: 0.7 };
    if (e.key === " " || e.key === "Enter") {
      g.aim = aim;
      return shoot();
    }
    let angle = Math.atan2(aim.uy, aim.ux);
    let { power } = aim;
    if (e.key === "ArrowLeft") angle -= 0.03;
    if (e.key === "ArrowRight") angle += 0.03;
    if (e.key === "ArrowUp") power = Math.min(1, power + 0.05);
    if (e.key === "ArrowDown") power = Math.max(0.1, power - 0.05);
    g.aim = { ux: Math.cos(angle), uy: Math.sin(angle), power };
    draw();
  }

  const hint = t("Your turn: pull back from the white ball, then let go.");
  return (
    <div className="hero-table">
      <div className="lamp" aria-hidden="true">
        <span className="lamp-light" />
        <svg viewBox="0 0 300 84">
          <defs><linearGradient id="lamp-gold" x1="0" x2="1"><stop offset="0" stopColor="var(--gold-dark)" /><stop offset="0.5" stopColor="var(--gold-light)" /><stop offset="1" stopColor="var(--gold-dark)" /></linearGradient></defs>
          <path d="M75 -90 V36 M225 -90 V36" stroke="var(--secondary)" strokeWidth="2" />
          <path d="M34 36 H266 L292 76 H8Z" fill="url(#lamp-gold)" />
          <path d="M8 76 H292 V82 H8Z" fill="var(--gold-dark)" />
        </svg>
      </div>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        tabIndex={0}
        role="application"
        aria-label={t("Playable pool table. Left and right arrows aim, up and down change the power, space takes the shot.")}
        onKeyDown={onKeyDown}
      />
      <div className="hero-table-bar">
        {/* Not announced during the demo, so screen readers are not interrupted */}
        <p aria-live={demo ? "off" : "polite"}>{demo ? hint : note ? t(note.text, note.vars) : potted ? t("{n} of 10 potted", { n: potted }) : hint}</p>
        <div>
          <button type="button" onClick={() => setDemo(!demo)}>{demo ? <><FiPause /> {t("Pause")}</> : <><FiPlay /> {t("Demo")}</>}</button>
          <button type="button" onClick={reset}><FiRefreshCw /> {t("New rack")}</button>
        </div>
      </div>
    </div>
  );
}
