import Link from "next/link";
import { FiUser } from "react-icons/fi";
import { LanguageSwitch, ThemeToggle } from "@/components/Prefs";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Settings"), robots: { index: false } };
}

// Display preferences. Personal details and the password are in My profile.
export default async function SettingsPage() {
  const t = await getT();
  return (
    <div className="acc-page">
      <div className="acc-hello">
        <div><h1>{t("Settings")}</h1><p>{t("Choose how the website looks and which language it uses.")}</p></div>
      </div>
      <section className="account-card acc-prefs">
        <h2>{t("Preferences")}</h2>
        <div className="acc-pref"><span><b>{t("Language")}</b><small>{t("English or Kinyarwanda")}</small></span><LanguageSwitch /></div>
        <div className="acc-pref"><span><b>{t("Light or dark")}</b><small>{t("Choose how the website looks")}</small></span><ThemeToggle /></div>
      </section>
      <p className="notice"><FiUser aria-hidden="true" /> {t("To change your name, phone number, email or password, open")} <Link href="/account/profile" className="link">{t("My profile")}</Link>.</p>
    </div>
  );
}
