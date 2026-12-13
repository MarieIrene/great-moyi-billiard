"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiBriefcase, FiCalendar, FiGrid, FiHome, FiLogOut, FiMessageCircle, FiPackage, FiSettings, FiShoppingBag, FiShoppingCart, FiTool, FiUser,
} from "react-icons/fi";
import Logo from "./Logo";
import { LanguageSwitch, ThemeToggle, useT } from "./Prefs";
import { useCart } from "./Providers";
import { logout, send } from "@/lib/client";

const MINE = [
  ["/account", "Overview", FiGrid],
  ["/account/orders", "My orders", FiShoppingBag, "orders"],
  ["/account/bookings", "My bookings", FiCalendar, "bookings"],
  ["/account/profile", "My profile", FiUser],
  ["/account/settings", "Settings", FiSettings],
];
const SITE = [
  ["/", "Home page", FiHome],
  ["/products", "Shop", FiPackage],
  ["/services", "Services", FiBriefcase],
  ["/book", "Book a service", FiTool],
  ["/contact", "Contact us", FiMessageCircle],
];

function LogoutButton({ className, children }) {
  const t = useT();
  const [leaving, setLeaving] = useState(false);
  return (
    <button type="button" className={className} disabled={leaving} onClick={() => { setLeaving(true); logout("/"); }} title={t("Log out")}>
      {leaving ? <span className="btn-spinner" aria-hidden="true" /> : <FiLogOut aria-hidden="true" />}
      {children}
    </button>
  );
}

// The customer's side menu, fixed to the left edge. It is shown on every page
// while a customer is logged in (icons only on small screens).
export function CustomerSidebar({ name, phone, counts = {} }) {
  const t = useT();
  const pathname = usePathname();
  const cart = useCart();
    // Opening My orders or My bookings marks its updates as read, so its number goes away.
  const section = pathname.startsWith("/account/orders") ? "orders" : pathname.startsWith("/account/bookings") ? "bookings" : "";
  const waiting = section ? counts[section] : 0;
  // The number that was read, per section; it stays hidden until the server sends a new one.
  const [read, setRead] = useState({});
  useEffect(() => {
    if (!waiting || read[section] === waiting) return;
    send("/api/account", { action: "seen", section }).then(() => setRead((r) => ({ ...r, [section]: waiting }))).catch(() => {});
  }, [section, waiting]);
  const shown = (key) => (key === section || read[key] === counts[key] ? 0 : counts[key]);
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const item = ([href, label, Icon, count]) => {
    const current = href === "/account" || href === "/" ? pathname === href : pathname.startsWith(href);
    return (
      <Link key={href} href={href} aria-current={current ? "page" : undefined} title={t(label)}>
        <Icon aria-hidden="true" />
        <span className="acc-label">{t(label)}</span>
        {count && shown(count) > 0 && <span className="acc-count" aria-label={t("{n} new updates", { n: shown(count) })}>{shown(count)}</span>}
      </Link>
    );
  };
  const bottom = BOTTOM;
  return (
    <>
    <aside className="acc-side">
      <Logo className="acc-logo" />
      <Link href="/account" className="acc-user" title={name}>
        <span className="acc-avatar" aria-hidden="true">{initials}</span>
        <span className="acc-label"><b>{name}</b><small>+{phone}</small></span>
      </Link>
      <nav className="acc-nav" aria-label={t("My dashboard")}>
        <p className="acc-nav-title">{t("My account")}</p>
        {MINE.map(item)}
        <p className="acc-nav-title">{t("Website")}</p>
        {SITE.map(item)}
        {cart?.count > 0 && (
          <button type="button" className="acc-cart" onClick={() => cart.setOpen(true)} title={t("Your cart")}>
            <FiShoppingCart aria-hidden="true" />
            <span className="acc-label">{t("Your cart")}</span>
            <span className="acc-count">{cart.count}</span>
          </button>
        )}
      </nav>
      <LogoutButton className="acc-logout"><span className="acc-label">{t("Log out")}</span></LogoutButton>
    </aside>
    {/* Phones: the five most used places, at the bottom of the screen. */}
    <nav className="acc-bottom" aria-label={t("My dashboard")}>
      {bottom.map(([href, label, Icon, count]) => {
        const on = href === "/account" ? pathname === href : href === "/account/profile" ? /^\/account\/(profile|settings)/.test(pathname) : pathname.startsWith(href);
        const n = count ? shown(count) : 0;
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}>
            <Icon aria-hidden="true" />
            <span>{t(label)}</span>
            {n > 0 && <b className="acc-count" aria-label={t("{n} new updates", { n })}>{n}</b>}
          </Link>
        );
      })}
      {cart?.count > 0 ? (
        <button type="button" onClick={() => cart.setOpen(true)}>
          <FiShoppingCart aria-hidden="true" /><span>{t("Cart")}</span><b className="acc-count">{cart.count}</b>
        </button>
      ) : (
        <Link href="/products" aria-current={pathname.startsWith("/products") ? "page" : undefined}><FiPackage aria-hidden="true" /><span>{t("Shop")}</span></Link>
      )}
    </nav>
    </>
  );
}

const BOTTOM = [
  ["/account", "Overview", FiGrid],
  ["/account/orders", "Orders", FiShoppingBag, "orders"],
  ["/account/bookings", "Bookings", FiCalendar, "bookings"],
  ["/account/profile", "Account", FiUser],
];

// On phones, My profile and Settings share one place in the bottom bar: tabs switch between them.
function AccountTabs() {
  const t = useT();
  const pathname = usePathname();
  if (!/^\/account\/(profile|settings)/.test(pathname)) return null;
  return (
    <nav className="acc-tabs" aria-label={t("Account")}>
      <Link href="/account/profile" aria-current={pathname.startsWith("/account/profile") ? "page" : undefined}>{t("My profile")}</Link>
      <Link href="/account/settings" aria-current={pathname.startsWith("/account/settings") ? "page" : undefined}>{t("Settings")}</Link>
    </nav>
  );
}

// The account pages: the side menu, and a top bar with Home and Log out.
export default function DashboardShell({ name, phone, counts = {}, children }) {
  const t = useT();
  return (
    <div className="acc">
      <a href="#main" className="skip-link">{t("Skip to content")}</a>
      <CustomerSidebar name={name} phone={phone} counts={counts} />
      <div className="acc-main">
        <header className="acc-top">
          <Link href="/" className="btn btn-line btn-sm acc-home"><FiHome aria-hidden="true" /> <span>{t("Home page")}</span></Link>
          <div className="acc-tools">
            <LanguageSwitch />
            <ThemeToggle />
            <LogoutButton className="btn btn-ink btn-sm acc-top-logout"><span>{t("Log out")}</span></LogoutButton>
          </div>
        </header>
        <main id="main" className="acc-content">
          <AccountTabs />
          {children}
        </main>
      </div>
    </div>
  );
}
