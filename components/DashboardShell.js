"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiCalendar, FiGrid, FiHome, FiLogOut, FiMessageCircle, FiPackage, FiSettings, FiShoppingBag, FiTool,
} from "react-icons/fi";
import Logo from "./Logo";
import { LanguageSwitch, ThemeToggle, useT } from "./Prefs";
import { logout } from "@/lib/client";

const MINE = [
  ["/account", "Overview", FiGrid],
  ["/account/orders", "My orders", FiShoppingBag, "orders"],
  ["/account/bookings", "My bookings", FiCalendar, "bookings"],
  ["/account/settings", "Settings", FiSettings],
];
const SITE = [
  ["/", "Home page", FiHome],
  ["/products", "Shop", FiPackage],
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

// The customer dashboard frame: a side menu fixed to the left edge on every
// account page (icons only on small phones), and a top bar with Home and Log out.
export default function DashboardShell({ name, phone, counts = {}, children }) {
  const t = useT();
  const pathname = usePathname();
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const item = ([href, label, Icon, count]) => {
    const current = href === "/account" ? pathname === href : href !== "/" && pathname.startsWith(href);
    return (
      <Link key={href} href={href} aria-current={current ? "page" : undefined} title={t(label)}>
        <Icon aria-hidden="true" />
        <span className="acc-label">{t(label)}</span>
        {count && counts[count] > 0 && <span className="acc-count" aria-label={t("{n} in progress", { n: counts[count] })}>{counts[count]}</span>}
      </Link>
    );
  };

  return (
    <div className="acc">
      <a href="#main" className="skip-link">{t("Skip to content")}</a>
      <aside className="acc-side">
        <Logo className="acc-logo" />
        <div className="acc-user" title={name}>
          <span className="acc-avatar" aria-hidden="true">{initials}</span>
          <span className="acc-label"><b>{name}</b><small>+{phone}</small></span>
        </div>
        <nav className="acc-nav" aria-label={t("My dashboard")}>
          <p className="acc-nav-title">{t("My account")}</p>
          {MINE.map(item)}
          <p className="acc-nav-title">{t("Website")}</p>
          {SITE.map(item)}
        </nav>
        <LogoutButton className="acc-logout"><span className="acc-label">{t("Log out")}</span></LogoutButton>
      </aside>
      <div className="acc-main">
        <header className="acc-top">
          <Link href="/" className="btn btn-line btn-sm acc-home"><FiHome aria-hidden="true" /> <span>{t("Home page")}</span></Link>
          <div className="acc-tools">
            <LanguageSwitch />
            <ThemeToggle />
            <LogoutButton className="btn btn-ink btn-sm acc-top-logout"><span>{t("Log out")}</span></LogoutButton>
          </div>
        </header>
        <main id="main" className="acc-content">{children}</main>
      </div>
    </div>
  );
}
