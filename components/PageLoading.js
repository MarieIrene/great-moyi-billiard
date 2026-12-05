"use client";
// Loading screen used by each page's loading.js: shown at once after a click,
// while the next page is fetched. The header and footer stay in place.
import { useT } from "./Prefs";

export default function Loading() {
  const t = useT();
  return (
    <div className="page-loading" role="status" aria-live="polite">
      <div className="page-loading-head">
        <div className="container">
          <span className="skeleton skeleton-title" />
          <span className="skeleton skeleton-line" />
        </div>
      </div>
      <div className="container page-loading-body">
        <span className="loading-ball" aria-hidden="true"><b>8</b></span>
        <span>{t("Loading…")}</span>
        <div className="skeleton-grid" aria-hidden="true">
          {[0, 1, 2].map((i) => <span key={i} className="skeleton skeleton-card" />)}
        </div>
      </div>
    </div>
  );
}
