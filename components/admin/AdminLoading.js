// Loading screen used by each dashboard page's loading.js.
export default function Loading() {
  return (
    <div className="admin-loading" role="status" aria-live="polite">
      <span className="loading-ball" aria-hidden="true"><b>8</b></span>
      <span>Loading…</span>
    </div>
  );
}
