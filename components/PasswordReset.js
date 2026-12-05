"use client";
import { startTransition, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiCheckCircle } from "react-icons/fi";
import { PasswordField } from "./AuthForm";
import ContactLink from "./ContactLink";
import { useT } from "./Prefs";
import { send } from "@/lib/client";

// Step 1: the customer asks for a link to choose a new password.
export function ForgotForm() {
  const t = useT();
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [emailOn, setEmailOn] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const data = await send("/api/auth/forgot", Object.fromEntries(new FormData(e.currentTarget)));
      setEmailOn(Boolean(data.email));
      setState("done");
    } catch (err) {
      setError(t(err.message));
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="form auth-form" role="status">
        <FiCheckCircle className="auth-done-icon" aria-hidden="true" />
        <h2>{t("We received your request")}</h2>
        <p>{emailOn
          ? t("If this account has an email address, we have sent it a link to choose a new password. Our team will also send the link on WhatsApp to the account's phone number.")
          : t("Our team will send a link to choose a new password on WhatsApp, to the phone number of this account. The link works for 24 hours.")}</p>
        <p className="small muted">{t("In a hurry? Message us and we will send it right away.")}</p>
        <div className="actions">
          <ContactLink className="btn btn-gold" />
          <Link href="/login" className="btn btn-line">{t("Back to log in")}</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="form auth-form" onSubmit={onSubmit}>
      <label>{t("Phone number or email")}<input name="login" required maxLength={120} autoComplete="username" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-gold btn-lg" disabled={state === "sending"}>{state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />{t("Please wait…")}</> : t("Send me a link")}</button>
      <p className="small auth-help">{t("Remembered it?")} <Link href="/login" className="link">{t("Log in")}</Link></p>
    </form>
  );
}

// Step 2: the customer opens the link and chooses a new password. They are then logged in.
export function ResetForm({ token }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    if (form.password !== form.confirm) return setError(t("The two passwords are not the same"));
    setBusy(true);
    try {
      await send("/api/auth/reset", { token, password: form.password });
      startTransition(() => {
        router.replace("/account");
        router.refresh();
      });
    } catch (err) {
      setError(t(err.message));
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="form auth-form">
        <h2>{t("This link is not complete")}</h2>
        <p>{t("Open the full link you received, or ask for a new one.")}</p>
        <Link href="/forgot-password" className="btn btn-gold">{t("Ask for a new link")}</Link>
      </div>
    );
  }

  return (
    <form className="form auth-form" onSubmit={onSubmit} autoComplete="off">
      <PasswordField label={t("New password (at least 8 characters)")} isNew fresh meter />
      <PasswordField name="confirm" label={t("Confirm password")} isNew fresh matches="password" />
      {error && <p className="form-error" role="alert">{error}</p>}
      {error && <Link href="/forgot-password" className="link">{t("Ask for a new link")}</Link>}
      <button className="btn btn-gold btn-lg" disabled={busy}>{busy ? <><span className="btn-spinner" aria-hidden="true" />{t("Please wait…")}</> : t("Save and log in")}</button>
    </form>
  );
}
