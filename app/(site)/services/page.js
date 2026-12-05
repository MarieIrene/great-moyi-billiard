import Link from "next/link";
import PageHead from "@/components/PageHead";
import ServiceIcon from "@/components/ServiceIcon";
import ContactLink from "@/components/ContactLink";
import { getServices } from "@/lib/db";
import { formatRWF } from "@/lib/format";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return {
    title: t("Delivery, installation, repair and renovation"),
    description: t("Book pool table delivery, installation, repair, renovation, maintenance and customization in Rwanda."),
  };
}

export default async function ServicesPage() {
  const [all, t] = await Promise.all([getServices(), getT()]);
  const services = all.filter((s) => s.active);
  return (
    <>
      <PageHead title={t("Services")} scene="break">{t("Choose a service, pick a day and a time, and our team will confirm your booking.")}</PageHead>
      <section className="section-tight container">
        <div className="service-grid">
          {services.map((s) => (
            <article key={s.id} className="service-card">
              <ServiceIcon name={s.icon} />
              <h2>{s.name}</h2>
              <p><b>{s.summary}</b></p>
              <p className="muted">{s.description}</p>
              <p className="service-price">
                {[s.price != null ? t("From {price}", { price: formatRWF(s.price) }) : t("We confirm any cost before work starts"), s.duration].filter(Boolean).join(" · ")}
              </p>
              <Link href={`/book?service=${s.id}`} className="btn btn-ink">{t("Book")}<span className="sr-only"> {s.name}</span></Link>
            </article>
          ))}
        </div>
        <div className="notice service-help">
          <p><b>{t("Not sure what you need?")}</b> {t("Tell us what is happening with your table and we will advise you.")}</p>
          <ContactLink />
        </div>
      </section>
    </>
  );
}
