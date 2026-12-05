// Shown at once while an account page loads; the side menu stays in place.
export default function Loading() {
  return (
    <div className="acc-page" role="status" aria-live="polite">
      <span className="skeleton skeleton-title" />
      <div className="skeleton-grid" aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} className="skeleton skeleton-card" />)}
      </div>
    </div>
  );
}
