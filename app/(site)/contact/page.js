import { FiPhone } from "react-icons/fi";
import ContactForm from "@/components/ContactForm";
import ContactLink from "@/components/ContactLink";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/db";
import { telLink, whatsappLink } from "@/lib/site";

export const metadata = { title: "Contact and location", description: "Find the Great Moyi Billiards showroom in Kigali, or send us a message." };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <PageHead title="Contact us" scene="break">{s.hours}</PageHead>
      <section className="section-tight container two-col">
        <div>
          <dl className="facts">
            <div><dt>Showroom</dt><dd>{s.address}<br />{s.landmark}</dd></div>
            {s.phone && <div><dt>Phone</dt><dd><a className="link" href={telLink(s.phone)}>{s.phone}</a></dd></div>}
            {whatsappLink(s) && <div><dt>WhatsApp</dt><dd><a className="link" href={whatsappLink(s)} target="_blank" rel="noreferrer">+{s.whatsapp}</a></dd></div>}
            {s.email && <div><dt>Email</dt><dd><a className="link" href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
          </dl>
          <div className="actions">
            {s.phone && <a className="btn btn-gold" href={telLink(s.phone)}><FiPhone /> Call us</a>}
            {whatsappLink(s) && <ContactLink className="btn btn-ink" text="Hello Great Moyi Billiards!">Chat on WhatsApp</ContactLink>}
          </div>
          <iframe
            className="map"
            title="Map of our area"
            src={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
        <ContactForm />
      </section>
    </>
  );
}
