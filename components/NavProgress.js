"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// A thin gold bar at the top of the window that starts the moment a link is
// clicked, so every click answers at once, even while the next page is loading.
export default function NavProgress() {
  const pathname = usePathname();
  const [state, setState] = useState("idle"); // idle, busy, then done (fills up and fades out)

  // The new page is showing: finish the bar.
  useEffect(() => {
    setState((s) => (s === "busy" ? "done" : s));
    const t = setTimeout(() => setState((s) => (s === "done" ? "idle" : s)), 500);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    let timer = 0;
    const onClick = (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      setState("busy");
      clearTimeout(timer);
      timer = setTimeout(() => setState("idle"), 15000); // never stays on screen forever
    };
    // Capture phase: runs before Next.js links take over the click.
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(timer);
    };
  }, []);

  return <div className={`nav-progress nav-progress-${state}`} aria-hidden="true" />;
}
