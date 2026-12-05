"use client";
import { useUser } from "./Providers";
import { useT } from "./Prefs";

// First name, last name, phone and email, shared by every public form.
// Filled in for logged-in customers, but never on the sign-up form.
export default function ContactFields({ email = true, signUp = false }) {
  const t = useT();
  const viewer = useUser();
  const user = signUp ? null : viewer;
  const phone = user?.phone ? `+${user.phone}` : "";
  const first = user?.firstName ?? user?.name?.split(" ")[0] ?? "";
  const last = user?.lastName ?? user?.name?.split(" ").slice(1).join(" ") ?? "";
  const auto = (v) => (signUp ? "off" : v);
  return (
    <>
      <div className="form-row">
        <label>{t("First name")}<input name="firstName" required maxLength={50} defaultValue={first} autoComplete="given-name" /></label>
        <label>{t("Last name")}<input name="lastName" required maxLength={50} defaultValue={last} autoComplete="family-name" /></label>
      </div>
      <label>{t("Phone number")}<input name="phone" type="tel" required maxLength={30} defaultValue={phone} autoComplete={auto("tel")} placeholder="0788 123 456" /></label>
      {email && <label>{t("Email (optional)")}<input name="email" type="email" maxLength={120} defaultValue={user?.email} autoComplete={auto("email")} /></label>}
    </>
  );
}
