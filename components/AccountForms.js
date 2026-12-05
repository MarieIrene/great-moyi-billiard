"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PasswordField } from "./AuthForm";
import { useT } from "./Prefs";
import { send } from "@/lib/client";

// Sends one account action, then shows the result under its form.
function AccountForm({ action, title, done, button, clear = false, className = "", children }) {
  const t = useT();
  const router = useRouter();
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState("sending");
    setError("");
    try {
      await send("/api/account", { ...Object.fromEntries(new FormData(form)), action });
      if (clear) form.reset();
      setState("done");
      router.refresh();
    } catch (err) {
      setError(t(err.message));
      setState("idle");
    }
  }

  return (
    <form className={`form ${className}`} onSubmit={onSubmit}>
      <h2>{title}</h2>
      {children}
      {error && <p className="form-error" role="alert">{error}</p>}
      {state === "done" && <p className="notice notice-ok" role="status">{done}</p>}
      <button className="btn btn-ink" disabled={state === "sending"}>{state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />{t("Please wait…")}</> : button}</button>
    </form>
  );
}

export function ClaimForm() {
  const t = useT();
  return (
    <AccountForm action="claim" title={t("Add an earlier order or booking")} done={t("Added to your account.")} button={t("Add to my account")} clear className="account-card">
      <p className="muted">{t("Did you order or book without this account? Use the reference and the phone number you gave then.")}</p>
      <div className="form-row">
        <label>{t("Reference")}<input name="ref" required maxLength={20} placeholder="GMO-ABC234" autoComplete="off" /></label>
        <label>{t("Phone number")}<input name="phone" type="tel" required maxLength={30} autoComplete="tel" /></label>
      </div>
    </AccountForm>
  );
}

export default function AccountForms({ user }) {
  const t = useT();
  return (
    <>
      <AccountForm action="profile" title={t("Personal information")} done={t("Your details are saved.")} button={t("Save details")} className="account-card">
        <div className="form-row">
          <label>{t("First name")}<input name="firstName" required maxLength={50} defaultValue={user.firstName} autoComplete="given-name" /></label>
          <label>{t("Last name")}<input name="lastName" required maxLength={50} defaultValue={user.lastName} autoComplete="family-name" /></label>
        </div>
        <label>{t("Phone number")}<input name="phone" type="tel" required maxLength={30} defaultValue={`+${user.phone}`} autoComplete="tel" /></label>
        <label>{t("Email (optional)")}<input name="email" type="email" maxLength={120} defaultValue={user.email} autoComplete="email" /></label>
      </AccountForm>
      <AccountForm action="password" title={t("Change password")} done={t("Password changed. Your other devices are logged out.")} button={t("Change password")} clear className="account-card">
        <PasswordField name="current" label={t("Current password")} />
        <PasswordField name="next" label={t("New password (at least 8 characters)")} isNew fresh meter />
        <PasswordField name="confirm" label={t("Confirm password")} isNew fresh matches="next" />
      </AccountForm>
    </>
  );
}
