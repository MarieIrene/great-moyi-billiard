import Link from "next/link";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/db";
import { site } from "@/lib/site";

export const metadata = { title: "About us", description: site.description };

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <>
      <PageHead title="About us" scene="rack">A billiards company based in Kigali.</PageHead>
      <section className="section-tight container prose">
        <p>{site.name} sells pool tables, coin and Mobile Money systems, accessories and other sports equipment in Rwanda.</p>
        <p>Our work does not stop at the sale. We deliver and install tables, then repair, renovate, maintain and move them. We also customise tables with your branding, token value and payment system.</p>
        <h2>What you can count on</h2>
        <ul>
          <li>Every table includes a guarantee period.</li>
          <li>Delivery and installation are free in our service areas.</li>
          <li>We confirm stock and the full price before you pay.</li>
        </ul>
        <h2>Visit us</h2>
        <p>{[s.address, s.landmark, s.hours].filter(Boolean).join(". ")}.</p>
        <div className="actions">
          <Link href="/products" className="btn btn-gold">Shop</Link>
          <Link href="/contact" className="btn btn-line">Find us</Link>
        </div>
      </section>
    </>
  );
}
