"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiMenu, FiShoppingCart, FiUser, FiX } from "react-icons/fi";
import { InstallButton } from "./InstallApp";
import Logo from "./Logo";
import ScrollBall from "./ScrollBall";
import { useCart, useSettings, useUser } from "./Providers";
import { telLink } from "@/lib/site";

const NAV = [
  { href: "/products", label: "Shop" },
  { href: "/services", label: "Services" },
  { href: "/customize", label: "Design a table" },
  { href: "/track", label: "Track" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const settings = useSettings();
  const cart = useCart();
  const user = useUser();
  const account =
    user?.role === "admin" ? { href: "/admin", label: "Dashboard" }
    : user ? { href: "/account", label: user.name.split(" ")[0], title: "My account" }
    : { href: "/login", label: "Log in" };

  useEffect(() => setMenu(false), [pathname]);

  return (
    <header className="header" onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
      <div className="topbar">
        <div className="container topbar-inner">
          <span>{settings.announcement || settings.hours}</span>
          <span className="topbar-side">
            {settings.announcement && settings.hours}
            {settings.phone && <a href={telLink(settings.phone)}>{settings.phone}</a>}
          </span>
        </div>
      </div>
      <div className="container header-inner">
        <Logo />
        <nav id="main-nav" className={`nav ${menu ? "nav-open" : ""}`} aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={pathname.startsWith(n.href) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
          <Link href="/book" className="btn btn-gold btn-sm">Book a service</Link>
          <InstallButton className="btn btn-line nav-install" />
        </nav>
        <div className="header-tools">
          <Link href={account.href} className="btn btn-line btn-sm account-btn" title={account.title}>
            <FiUser aria-hidden="true" /> {account.title && <span className="sr-only">My account: </span>}<span className="account-name">{account.label}</span>
          </Link>
          <button className="tool-btn" onClick={() => cart.setOpen(true)} aria-label={`Open cart, ${cart.count} ${cart.count === 1 ? "item" : "items"}`}>
            <FiShoppingCart />
            {cart.count > 0 && <span className="cart-count">{cart.count}</span>}
          </button>
          <button className="tool-btn menu-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-controls="main-nav" aria-label={menu ? "Close menu" : "Open menu"}>
            {menu ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>
      <ScrollBall />
    </header>
  );
}
