"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiCalendar, FiCreditCard, FiExternalLink, FiGrid, FiHelpCircle, FiImage, FiLogOut, FiMail, FiMenu,
  FiPackage, FiSettings, FiShoppingCart, FiStar, FiTool, FiUser, FiUsers,
} from "react-icons/fi";
import Logo from "../Logo";
import { ThemeToggle } from "../Prefs";
import SideDrawer from "../SideDrawer";
import { logout } from "@/lib/client";

const GROUPS = [
  ["Daily work", [
    ["/admin", "Overview", FiGrid],
    ["/admin/orders", "Orders", FiShoppingCart, "orders"],
    ["/admin/bookings", "Bookings", FiCalendar, "bookings"],
    ["/admin/payments", "Payments", FiCreditCard],
    ["/admin/messages", "Messages", FiMail, "messages"],
    ["/admin/customers", "Customers", FiUsers, "customers"],
  ]],
  ["Website", [
    ["/admin/products", "Products", FiPackage],
    ["/admin/services", "Services", FiTool],
    ["/admin/reviews", "Reviews", FiStar, "reviews"],
    ["/admin/gallery", "Gallery", FiImage],
    ["/admin/faqs", "Questions", FiHelpCircle],
    ["/admin/settings", "Settings", FiSettings],
  ]],
  ["My account", [
    ["/admin/profile", "My profile", FiUser],
  ]],
];

export default function AdminShell({ counts, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);

  useEffect(() => setMenu(false), [pathname]);

  // Brings in new orders and bookings while the dashboard is open.
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30000);
    return () => clearInterval(timer);
  }, [router]);

  const isActive = (href) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  const links = (
    <>
      {GROUPS.map(([title, group]) => (
        <div key={title}>
          <p>{title}</p>
          {group.map(([href, label, Icon, count]) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}>
              <Icon /> {label}
              {counts[count] > 0 && <span className="count" aria-label={`${counts[count]} waiting`}>{counts[count]}</span>}
            </Link>
          ))}
        </div>
      ))}
      <div className="side-foot">
        <div className="side-theme"><span>Light or dark</span><ThemeToggle /></div>
        <Link href="/" target="_blank"><FiExternalLink /> View website</Link>
        <button onClick={() => logout("/login")}><FiLogOut /> Log out</button>
      </div>
    </>
  );

  return (
    <div className="admin">
      <aside className="side no-print">
        <div className="side-head">
          <Logo href="/admin" />
          <button className="menu-toggle" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu} aria-label="Open menu">
            <FiMenu />
          </button>
        </div>
        <nav className="side-links" aria-label="Admin">{links}</nav>
      </aside>
      <SideDrawer open={menu} onClose={() => setMenu(false)} label="Admin menu" head={<Logo href="/admin" />}>
        <div className="side side-in-drawer"><nav aria-label="Admin">{links}</nav></div>
      </SideDrawer>
      <main className="admin-main">{children}</main>
    </div>
  );
}
