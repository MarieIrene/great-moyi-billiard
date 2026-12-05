import AccountForms from "@/components/AccountForms";
import { LanguageSwitch, ThemeToggle } from "@/components/Prefs";
import { loadAccount } from "../data";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Settings"), robots: { index: false } };
}

// Personal details, password and display preferences, kept off the main dashboard.
export default async function SettingsPage() {
  const [{ user }, t] = await Promise.all([loadAccount(), getT()]);
  return (
    <div className="acc-page">
      <div className="acc-hello">
        <div><h1>{t("Settings")}</h1><p>{t("Your personal information, password and preferences.")}</p></div>
      </div>
      <div className="dash-forms">
        <AccountForms user={{ firstName: user.firstName, lastName: user.lastName, phone: user.phone, email: user.email }} />
      </div>
      <section className="account-card acc-prefs">
        <h2>{t("Preferences")}</h2>
        <div className="acc-pref"><span><b>{t("Language")}</b><small>{t("English or Kinyarwanda")}</small></span><LanguageSwitch /></div>
        <div className="acc-pref"><span><b>{t("Light or dark")}</b><small>{t("Choose how the website looks")}</small></span><ThemeToggle /></div>
      </section>
    </div>
  );
}
