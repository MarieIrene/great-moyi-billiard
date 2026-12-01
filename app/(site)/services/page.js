import Link from "next/link";
import PageHead from "@/components/PageHead";
import ServiceIcon from "@/components/ServiceIcon";
import ContactLink from "@/components/ContactLink";
import { getServices } from "@/lib/db";
import { formatRWF } from "@/lib/format";

export const metadata = {
  title: "Delivery, installation, repair and renovation",
  description: "Book pool table delivery, installation, repair, renovation, maintenance and customization in Rwanda.",
};

export default async function ServicesPage() {
  const services = (await getServices()).filter((s) => s.active);
  return (
    <>
      <PageHead title="Services" scene="break">Choose a service, pick a day and a time, and our team will confirm your booking.</PageHead>
      <section className="section-tight container">
        <div className="service-grid">
          {services.map((s) => (
            <article key={s.id} className="service-card">
              <ServiceIcon name={s.icon} />
              <h2>{s.name}</h2>
              <p><b>{s.summary}</b></p>
              <p className="muted">{s.description}</p>
              <p className="service-price">
                {[s.price != null ? `From ${formatRWF(s.price)}` : "We confirm any cost before work starts", s.duration].filter(Boolean).join(" · ")}
              </p>
              <Link href={`/book?service=${s.id}`} className="btn btn-ink">Book<span className="sr-only"> {s.name}</span></Link>
            </article>
          ))}
        </div>
        <div className="notice service-help">
          <p><b>Not sure what you need?</b> Tell us what is happening with your table and we will advise you.</p>
          <ContactLink text="Hello, I need advice about my pool table." />
        </div>
      </section>
    </>
  );
}
