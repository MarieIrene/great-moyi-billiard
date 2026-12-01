"use client";
import { useEffect, useRef } from "react";
import Ball, { Shine } from "./Ball";

// An 8-ball that rolls along the bottom of the header as the visitor scrolls.
export default function ScrollBall() {
  const track = useRef(null);
  const ball = useRef(null);
  const spin = useRef(null);
  const line = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const size = ball.current.clientWidth;
      const distance = progress * (track.current.clientWidth - size);
      ball.current.style.transform = `translateX(${distance}px)`;
      // Turns by exactly the distance it travels, so it rolls instead of sliding.
      spin.current.setAttribute("transform", `rotate(${(distance / (Math.PI * size)) * 360})`);
      line.current.style.transform = `scaleX(${progress})`;
    };
    const request = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    const observer = new ResizeObserver(request); // page height changes too, e.g. on navigation
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", request);
    };
  }, []);

  return (
    <div className="scroll-ball" ref={track} aria-hidden="true">
      <span className="scroll-line" ref={line} />
      <svg ref={ball} viewBox="-20 -20 40 40">
        <g ref={spin}><Ball n={8} r={20} /></g>
        <Shine r={20} />
      </svg>
    </div>
  );
}
