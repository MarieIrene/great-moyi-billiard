import Link from "next/link";
import { FaEnvelope, FaFacebookF, FaInstagram, FaMapMarkerAlt, FaPhoneAlt, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { FiClock } from "react-icons/fi";
import { InstallButton } from "./InstallApp";
import Logo from "./Logo";
import { getT } from "@/lib/i18n-server";
import { site, telLink, whatsappLink } from "@/lib/site";

// Each network in its own brand colours, as people know them.
const NETWORKS = [
  ["facebook", "Facebook", FaFacebookF],
  ["instagram", "Instagram", FaInstagram],
  ["tiktok", "TikTok", FaTiktok],
];

export default async function Footer({ settings, hasGallery }) {
  const t = await getT();
  const wa = whatsappLink(settings);
  const socials = [
    ...NETWORKS.filter(([key]) => settings[key]).map(([key, name, Icon]) => ({ key, name, Icon, url: settings[key] })),
    ...(wa ? [{ key: "whatsapp", name: "WhatsApp", Icon: FaWhatsapp, url: wa }] : []),
  ];

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>{t("Pool tables, payment systems and sports equipment. We sell, deliver, install, repair and renovate.")}</p>
          {socials.length > 0 && (
            <ul className="footer-social" aria-label={t("Follow us")}>
              {socials.map(({ key, name, Icon, url }) => (
                <li key={key}>
                  <a href={url} target="_blank" rel="noreferrer" className={`social social-${key}`} aria-label={name} title={name}><Icon aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label={t("Shop")}>
          <h2>{t("Shop")}</h2>
          <Link href="/products">{t("All products")}</Link>
          <Link href="/products?category=tables">{t("Pool tables")}</Link>
          <Link href="/products?category=machines">{t("Coin & cashless systems")}</Link>
          <Link href="/products?category=accessories">{t("Accessories")}</Link>
        </nav>
        <nav aria-label={t("Services")}>
          <h2>{t("Services")}</h2>
          <Link href="/services">{t("Our services")}</Link>
          <Link href="/book">{t("Book a service")}</Link>
          <Link href="/book?tab=track">{t("Track an order or booking")}</Link>
          <Link href="/account">{t("My dashboard")}</Link>
        </nav>
        <nav aria-label={t("Company")}>
          <h2>{t("Company")}</h2>
          <Link href="/about">{t("About us")}</Link>
          <Link href="/reviews">{t("Reviews")}</Link>
          {hasGallery && <Link href="/gallery">{t("Gallery")}</Link>}
          <Link href="/faq">{t("Questions and answers")}</Link>
          <Link href="/contact">{t("Contact us")}</Link>
        </nav>
        <div className="footer-contact">
          <h2>{t("Get in touch")}</h2>
          {settings.phone && <a href={telLink(settings.phone)}><span className="brand-ic brand-ic-phone"><FaPhoneAlt aria-hidden="true" /></span>{settings.phone}</a>}
          {wa && <a href={wa} target="_blank" rel="noreferrer"><span className="brand-ic brand-ic-whatsapp"><FaWhatsapp aria-hidden="true" /></span>WhatsApp</a>}
          {settings.email && <a href={`mailto:${settings.email}`}><span className="brand-ic brand-ic-mail"><FaEnvelope aria-hidden="true" /></span>{settings.email}</a>}
          <p><span className="brand-ic brand-ic-map"><FaMapMarkerAlt aria-hidden="true" /></span>{[settings.address, t(settings.landmark)].filter(Boolean).join(", ")}</p>
          <p><span className="brand-ic brand-ic-clock"><FiClock aria-hidden="true" /></span>{t(settings.hours)}</p>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>© {new Date().getFullYear()} {site.name}. {t("All rights reserved.")}</span>
          <span className="footer-legal">
            <Link href="/privacy">{t("Privacy")}</Link>
            <Link href="/terms">{t("Terms")}</Link>
            <InstallButton className="footer-install" />
          </span>
        </div>
      </div>
    </footer>
  );
}
