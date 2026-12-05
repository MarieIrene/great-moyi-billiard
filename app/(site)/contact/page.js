import { FiPhone } from "react-icons/fi";
import ContactForm from "@/components/ContactForm";
import { FaWhatsapp } from "react-icons/fa";
import PageHead from "@/components/PageHead";
import { getSettings } from "@/lib/db";
import { telLink, whatsappLink } from "@/lib/site";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Contact and location"), description: t("Find the Great Moyi Billiards showroom in Kigali, or send us a message.") };
}

export default async function ContactPage() {
  const [s, t] = await Promise.all([getSettings(), getT()]);
  return (
    <>
      <PageHead title={t("Contact us")} scene="break">{t(s.hours)}</PageHead>
      <section className="section-tight container two-col">
        <div>
          <dl className="facts">
            <div><dt>{t("Showroom")}</dt><dd>{s.address}<br />{t(s.landmark)}</dd></div>
            {s.phone && <div><dt>{t("Phone")}</dt><dd><a className="link" href={telLink(s.phone)}>{s.phone}</a></dd></div>}
            {whatsappLink(s) && <div><dt>WhatsApp</dt><dd><a className="link" href={whatsappLink(s)} target="_blank" rel="noreferrer">+{s.whatsapp}</a></dd></div>}
            {s.email && <div><dt>{t("Email")}</dt><dd><a className="link" href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
          </dl>
          <div className="actions">
            {s.phone && <a className="btn btn-gold" href={telLink(s.phone)}><FiPhone /> {t("Call us")}</a>}
            {whatsappLink(s, t("Hello Great Moyi Billiards!")) && <a className="btn btn-ink" href={whatsappLink(s, t("Hello Great Moyi Billiards!"))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" /> {t("Chat on WhatsApp")}</a>}
          </div>
          <iframe
            className="map"
            title={t("Map of our area")}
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
