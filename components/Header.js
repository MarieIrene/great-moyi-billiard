"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiCalendar, FiHome, FiMenu, FiPhone, FiShoppingBag, FiShoppingCart, FiTool, FiUser } from "react-icons/fi";
import { FaPhoneAlt } from "react-icons/fa";
import { InstallButton } from "./InstallApp";
import Logo from "./Logo";
import ScrollBall from "./ScrollBall";
import SideDrawer from "./SideDrawer";
import { useCart, useSettings, useUser } from "./Providers";
import { LanguageSwitch, ThemeToggle, useT } from "./Prefs";
import { telLink } from "@/lib/site";

const NAV = [
  { href: "/products", label: "Shop", icon: FiShoppingBag },
  { href: "/services", label: "Services", icon: FiTool },
  { href: "/contact", label: "Contact", icon: FiPhone },
];

export default function Header() {
  const t = useT();
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const settings = useSettings();
  const cart = useCart();
  const user = useUser();
  const account =
    user?.role === "admin" ? { href: "/admin", label: t("Dashboard") }
    : user ? { href: "/account", label: user.firstName || user.name.split(" ")[0], title: t("My dashboard") }
    : { href: "/login", label: t("Log in") };

  useEffect(() => setMenu(false), [pathname]);

  return (
    <header className={user?.role === "customer" ? "header header-side" : "header"}>
      <div className="topbar">
        <div className="container topbar-inner">
          <span>{t(settings.announcement || settings.hours)}</span>
          <span className="topbar-side">
            {settings.announcement && t(settings.hours)}
            {settings.phone && <a href={telLink(settings.phone)}>{settings.phone}</a>}
          </span>
        </div>
      </div>
      <div className="container header-inner">
        <Logo />
        <nav className="nav" aria-label={t("Main")}>
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>{t("Home")}</Link>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={pathname.startsWith(n.href) ? "page" : undefined}>
              {t(n.label)}
            </Link>
          ))}
          <Link href="/book" className="btn btn-gold btn-sm">{t("Book a service")}</Link>
        </nav>
        <div className="header-tools">
          <div className="prefs"><LanguageSwitch /><ThemeToggle /></div>
          <Link href={account.href} className="btn btn-line btn-sm account-btn" title={account.title}>
            <FiUser aria-hidden="true" /> {account.title && <span className="sr-only">{account.title}: </span>}<span className="account-name">{account.label}</span>
          </Link>
          <button className="tool-btn menu-btn" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu} aria-label={t("Open menu")}>
            <FiMenu />
          </button>
        </div>
      </div>
      <SideDrawer open={menu} onClose={() => setMenu(false)} label={t("Menu")} head={<Logo />}>
        <nav className="side-nav" aria-label={t("Main")}>
          {[{ href: "/", label: "Home", icon: FiHome }, ...NAV].map(({ href, label, icon: Icon }) => {
            const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={current ? "page" : undefined}>
                <Icon aria-hidden="true" /> {t(label)}
              </Link>
            );
          })}
        </nav>
        <div className="side-actions">
          {cart.count > 0 && (
            <button type="button" className="btn btn-line" onClick={() => { setMenu(false); cart.setOpen(true); }}>
              <FiShoppingCart aria-hidden="true" /> {t("Your cart")} ({cart.count})
            </button>
          )}
          <Link href="/book" className="btn btn-gold"><FiCalendar aria-hidden="true" /> {t("Book a service")}</Link>
          <Link href={account.href} className="btn btn-line"><FiUser aria-hidden="true" /> {user ? account.title || account.label : t("Log in")}</Link>
          <InstallButton className="btn btn-line" />
        </div>
        <div className="side-foot">
          <div className="side-pref"><span>{t("Language")}</span><LanguageSwitch /></div>
          <div className="side-pref"><span>{t("Light or dark")}</span><ThemeToggle /></div>
          {settings.phone && <a className="side-phone" href={telLink(settings.phone)}><span className="brand-ic brand-ic-phone"><FaPhoneAlt aria-hidden="true" /></span> {settings.phone}</a>}
        </div>
      </SideDrawer>
      <ScrollBall />
    </header>
  );
}
