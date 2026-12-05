import Link from "next/link";
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { FiArrowRight, FiClock, FiMail, FiMapPin, FiPhone, FiShield, FiSmartphone, FiTruck } from "react-icons/fi";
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
  const promises = [
    [FiTruck, t("Free delivery and installation"), t("In our service areas")],
    [FiShield, t("Guarantee on every table"), t("Repairs by our own team")],
    [FiSmartphone, t("Pay with Mobile Money"), t("Only after we confirm the price")],
  ];

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-cta">
          <div>
            <h2>{t("Ready to play?")}</h2>
            <p>{t("Order a table, book our team or ask us anything. We answer quickly.")}</p>
          </div>
          <div className="actions">
            <Link href="/products" className="btn btn-gold">{t("Browse the shop")} <FiArrowRight aria-hidden="true" /></Link>
            <Link href="/contact" className="btn btn-line">{t("Contact us")}</Link>
          </div>
        </div>

        <ul className="footer-promises">
          {promises.map(([Icon, title, note]) => (
            <li key={title}><Icon aria-hidden="true" /><span><b>{title}</b><small>{note}</small></span></li>
          ))}
        </ul>

        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>{t("Pool tables, payment systems and sports equipment. We sell, deliver, install, repair and renovate.")}</p>
            {socials.length > 0 && (
              <div className="footer-social">
                <span>{t("Follow us")}</span>
                <ul>
                  {socials.map(({ key, name, Icon, url }) => (
                    <li key={key}>
                      <a href={url} target="_blank" rel="noreferrer" className={`social social-${key}`} aria-label={name} title={name}><Icon aria-hidden="true" /></a>
                    </li>
                  ))}
                </ul>
              </div>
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
            <p><FiMapPin aria-hidden="true" /><span>{settings.address}{settings.landmark && <><br />{t(settings.landmark)}</>}</span></p>
            <p><FiClock aria-hidden="true" /><span>{t(settings.hours)}</span></p>
            {settings.phone && <a href={telLink(settings.phone)}><FiPhone aria-hidden="true" /><span>{settings.phone}</span></a>}
            {settings.email && <a href={`mailto:${settings.email}`}><FiMail aria-hidden="true" /><span>{settings.email}</span></a>}
            <InstallButton className="btn btn-line btn-sm" />
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>© {new Date().getFullYear()} {site.name}. {t("All rights reserved.")}</span>
          <span className="footer-legal">
            <Link href="/privacy">{t("Privacy")}</Link>
            <Link href="/terms">{t("Terms")}</Link>
            <Link href="/contact">{t("Contact us")}</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
