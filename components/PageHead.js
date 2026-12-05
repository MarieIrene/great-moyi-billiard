import BilliardScene from "./BilliardScene";

// compact: a shorter heading, for pages where the content should start sooner (the shop).
export default function PageHead({ title, scene = "break", compact = false, children }) {
  return (
    <section className={compact ? "page-head page-head-compact" : "page-head"}>
      <div className="container">
        <div className="page-head-text">
          <h1>{title}</h1>
          {children && <p>{children}</p>}
        </div>
        {!compact && <BilliardScene scene={scene} />}
      </div>
    </section>
  );
}
