import Link from "next/link";
import { InstallButton } from "./InstallApp";
import Logo from "./Logo";
import { site, telLink, whatsappLink } from "@/lib/site";

export default function Footer({ settings, hasGallery }) {
  const wa = whatsappLink(settings);
  const socials = [
    ["Facebook", settings.facebook],
    ["Instagram", settings.instagram],
    ["TikTok", settings.tiktok],
  ].filter(([, url]) => url);

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p>Pool tables, payment systems and sports equipment. We sell, deliver, install, repair and renovate.</p>
          <InstallButton className="btn btn-line btn-sm" />
          {socials.length > 0 && (
            <p className="footer-social">
              {socials.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}
            </p>
          )}
        </div>
        <nav aria-label="Shop">
          <h2>Shop</h2>
          <Link href="/products?category=tables">Pool tables</Link>
          <Link href="/products?category=machines">Coin & cashless systems</Link>
          <Link href="/products?category=accessories">Accessories</Link>
          <Link href="/customize">Design a table</Link>
        </nav>
        <nav aria-label="Help">
          <h2>Help</h2>
          <Link href="/book">Book a service</Link>
          <Link href="/account">My account</Link>
          <Link href="/track">Track an order or booking</Link>
          <Link href="/faq">Questions and answers</Link>
          <Link href="/reviews">Reviews</Link>
          {hasGallery && <Link href="/gallery">Gallery</Link>}
          <Link href="/about">About us</Link>
        </nav>
        <div className="footer-contact">
          <h2>Find us</h2>
          <p>{settings.address}<br />{settings.landmark}</p>
          <p>{settings.hours}</p>
          {settings.phone && <a href={telLink(settings.phone)}>{settings.phone}</a>}
          {wa && <a href={wa} target="_blank" rel="noreferrer">WhatsApp</a>}
          {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
          <Link href="/contact">Map and contact form</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {site.name}</span>
        <span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/admin">Staff login</Link>
        </span>
      </div>
    </footer>
  );
}
