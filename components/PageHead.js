import BilliardScene from "./BilliardScene";

export default function PageHead({ title, scene = "break", children }) {
  return (
    <section className="page-head">
      <div className="container">
        <div className="page-head-text">
          <h1>{title}</h1>
          {children && <p>{children}</p>}
        </div>
        <BilliardScene scene={scene} />
      </div>
    </section>
  );
}
