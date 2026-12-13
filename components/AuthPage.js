import { redirect } from "next/navigation";
import { FiClock, FiCreditCard, FiLock, FiPackage, FiTruck } from "react-icons/fi";
import AuthForm from "./AuthForm";
import Link from "next/link";
import { getViewer } from "@/lib/accounts";
import { getSettings } from "@/lib/db";
import { getT } from "@/lib/i18n-server";

// Only plain paths on this website, so a link can never send someone elsewhere after login.
const safeNext = (v) => (typeof v === "string" && /^\/(?!\/)[\w\-/?=&]*$/.test(v) && !v.startsWith("/admin") ? v : "");

// The layout shared by log in, sign up, forgot password and reset password:
// a brand panel on the left and the form on the right (stacked on phones).
export async function AuthShell({ title, intro, children }) {
  const [t, settings] = await Promise.all([getT(), getSettings()]);
  return (
    <section className="auth-wrap">
      <div className="container auth-shell">
        <aside className="auth-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-sm.webp" alt="" width="300" height="229" className="auth-logo logo-for-light" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-on-dark-sm.webp" alt="" width="300" height="229" className="auth-logo logo-for-dark" />
          <h2>{t("Everything for pool, in one account")}</h2>
          <p>{t("Order tables, book our team and follow every step, from your phone or computer.")}</p>
          <ul className="auth-perks">
            <li><FiPackage aria-hidden="true" /><span><b>{t("All your orders in one place")}</b>{t("See what you ordered and where it is.")}</span></li>
            <li><FiTruck aria-hidden="true" /><span><b>{t("Delivery and installation")}</b>{t("Free in our service areas, with a guarantee.")}</span></li>
            <li><FiCreditCard aria-hidden="true" /><span><b>{t("Pay with Mobile Money")}</b>{t("Pay on the website in one tap, from your phone.")}</span></li>
            <li><FiClock aria-hidden="true" /><span><b>{t(settings.hours)}</b>{t("Our team is here to help.")}</span></li>
          </ul>
          <p className="auth-secure"><FiLock aria-hidden="true" /> {t("Your password is encrypted. Our team can never see it.")}</p>
        </aside>
        <div className="auth-panel">
          <div className="auth-panel-head">
            <h1>{title}</h1>
            {intro && <p>{intro}</p>}
          </div>
          {children}
          <p className="auth-support">
            {t("Need help?")}{" "}
            <Link href="/contact" className="link">{t("Contact us")}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default async function AuthPage({ mode, searchParams }) {
  const [params, viewer, t] = await Promise.all([searchParams, getViewer(), getT()]);
  const next = safeNext(params.next);
  if (viewer) redirect(viewer.role === "admin" ? "/admin" : next || "/account");
  const isNew = mode === "register";
  return (
    <AuthShell
      title={isNew ? t("Create your account") : t("Log in")}
      intro={isNew ? t("It is free and takes less than a minute.") : t("Log in to follow your orders, bookings and payments.")}
    >
      <AuthForm key={mode} mode={mode} next={next} />
    </AuthShell>
  );
}
