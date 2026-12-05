import Link from "next/link";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/db";
import { site } from "@/lib/site";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("About us"), description: site.description };
}

export default async function AboutPage() {
  const [s, t] = await Promise.all([getSettings(), getT()]);
  return (
    <>
      <PageHead title={t("About us")} scene="rack">{t("A billiards company based in Kigali.")}</PageHead>
      <section className="section-tight container prose">
        <p>{t("{name} sells pool tables, coin and Mobile Money systems, accessories and other sports equipment in Rwanda.", { name: site.name })}</p>
        <p>{t("Our work does not stop at the sale. We deliver and install tables, then repair, renovate, maintain and move them. We also customise tables with your branding, token value and payment system.")}</p>
        <h2>{t("What you can count on")}</h2>
        <ul>
          <li>{t("Every table includes a guarantee period.")}</li>
          <li>{t("Delivery and installation are free in our service areas.")}</li>
          <li>{t("We confirm stock and the full price before you pay.")}</li>
        </ul>
        <h2>{t("Visit us")}</h2>
        <p>{[s.address, t(s.landmark), t(s.hours)].filter(Boolean).join(". ")}.</p>
        <div className="actions">
          <Link href="/products" className="btn btn-gold">{t("Shop")}</Link>
          <Link href="/contact" className="btn btn-line">{t("Find us")}</Link>
        </div>
      </section>
    </>
  );
}
