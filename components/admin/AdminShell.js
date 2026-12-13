"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FiExternalLink, FiGrid, FiLogOut, FiPackage, FiSettings, FiShoppingCart, FiUsers } from "react-icons/fi";
import Logo from "../Logo";
import { ThemeToggle } from "../Prefs";
import { logout } from "@/lib/client";

// Five sections instead of a long list. The pages of a section are tabs at the top
// of the page. Phones get a bar at the bottom of the screen, computers a side menu.
const SECTIONS = [
  { label: "Overview", Icon: FiGrid, pages: [["/admin", "Overview"]] },
  { label: "Sales", Icon: FiShoppingCart, pages: [["/admin/orders", "Orders", "orders"], ["/admin/bookings", "Bookings", "bookings"], ["/admin/payments", "Payments", "payments"]] },
  { label: "Customers", Icon: FiUsers, pages: [["/admin/customers", "Customers", "customers"], ["/admin/messages", "Messages", "messages"], ["/admin/reviews", "Reviews", "reviews"]] },
  { label: "Shop", Icon: FiPackage, pages: [["/admin/products", "Products"], ["/admin/services", "Services"], ["/admin/gallery", "Gallery"], ["/admin/faqs", "Questions"]] },
  { label: "Settings", Icon: FiSettings, pages: [["/admin/settings", "Business settings"], ["/admin/profile", "My profile"]] },
];

const pageActive = (pathname, href) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

export default function AdminShell({ counts, children }) {
  const pathname = usePathname();
  const router = useRouter();

  // Brings in new orders and bookings while the dashboard is open.
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30000);
    return () => clearInterval(timer);
  }, [router]);

  const current = SECTIONS.find((s) => s.pages.some(([href]) => pageActive(pathname, href)));
  const waiting = (s) => s.pages.reduce((n, [, , key]) => n + (key ? counts[key] || 0 : 0), 0);

  const sectionLinks = SECTIONS.map((s) => {
    const n = waiting(s);
    return (
      <Link key={s.label} href={s.pages[0][0]} aria-current={s === current ? "page" : undefined}>
        <s.Icon aria-hidden="true" />
        <span className="nav-label">{s.label}</span>
        {n > 0 && <span className="count" aria-label={`${n} waiting`}>{n}</span>}
      </Link>
    );
  });

  return (
    <div className="admin">
      {/* Computers: a short side menu. */}
      <aside className="side no-print">
        <div className="side-head"><Logo href="/admin" /></div>
        <nav className="side-links" aria-label="Admin">
          <div>{sectionLinks}</div>
          <div className="side-foot">
            <div className="side-theme"><span>Light or dark</span><ThemeToggle /></div>
            <Link href="/" target="_blank"><FiExternalLink aria-hidden="true" /> View website</Link>
            <button onClick={() => logout("/login")}><FiLogOut aria-hidden="true" /> Log out</button>
          </div>
        </nav>
      </aside>

      {/* Phones: a slim top bar, and the sections at the bottom of the screen. */}
      <header className="admin-top no-print">
        <Logo href="/admin" />
        <div className="admin-top-actions">
          <ThemeToggle />
          <Link href="/" target="_blank" className="icon-btn" aria-label="View website" title="View website"><FiExternalLink /></Link>
          <button type="button" className="icon-btn" onClick={() => logout("/login")} aria-label="Log out" title="Log out"><FiLogOut /></button>
        </div>
      </header>
      <nav className="bottom-nav no-print" aria-label="Admin">{sectionLinks}</nav>

      <main className="admin-main">
        {current && current.pages.length > 1 && (
          <nav className="section-tabs no-print" aria-label={current.label}>
            {current.pages.map(([href, label, key]) => (
              <Link key={href} href={href} aria-current={pageActive(pathname, href) ? "page" : undefined}>
                {label}
                {key && counts[key] > 0 && <span className="count">{counts[key]}</span>}
              </Link>
            ))}
          </nav>
        )}
        {children}
      </main>
    </div>
  );
}
