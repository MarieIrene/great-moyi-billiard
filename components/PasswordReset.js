"use client";
import { startTransition, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiCheckCircle } from "react-icons/fi";
import { PasswordField } from "./AuthForm";
import ContactLink from "./ContactLink";
import { useT } from "./Prefs";
import { send } from "@/lib/client";

// Step 1: the customer types their email (they get a link) or phone number (they get a code).
export function ForgotForm() {
  const t = useT();
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [by, setBy] = useState("team");
  const [login, setLogin] = useState("");

  async function ask(value) {
    setState("sending");
    setError("");
    try {
      const data = await send("/api/auth/forgot", { login: value });
      setLogin(value);
      setBy(data.by || "team");
      setState("done");
    } catch (err) {
      setError(t(err.message));
      setState(login ? "done" : "idle");
    }
  }

  if (state !== "idle" && by === "phone") return <CodeForm login={login} again={() => ask(login)} sending={state === "sending"} askError={error} />;

  if (state === "done") {
    return (
      <div className="form auth-form" role="status">
        <FiCheckCircle className="auth-done-icon" aria-hidden="true" />
        <h2>{by === "email" ? t("Check your email") : t("We received your request")}</h2>
        <p>{by === "email"
          ? t("If an account uses {email}, we have sent it a link to choose a new password. The link works for 24 hours. Look in your spam folder too.", { email: login })
          : t("Our team will send a link to choose a new password on WhatsApp, to the phone number of this account. The link works for 24 hours.")}</p>
        <p className="small muted">{t("Nothing arrived? Message us and we will help you right away.")}</p>
        <div className="actions">
          <ContactLink className="btn btn-gold" />
          <Link href="/login" className="btn btn-line">{t("Back to log in")}</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="form auth-form" onSubmit={(e) => { e.preventDefault(); ask(new FormData(e.currentTarget).get("login")); }}>
      <label>{t("Phone number or email")}<input name="login" required maxLength={120} autoComplete="username" /></label>
      <p className="small muted">{t("With your email you get a link. With your phone number you get a code by SMS.")}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-gold btn-lg" disabled={state === "sending"}>{state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />{t("Please wait…")}</> : t("Continue")}</button>
      <p className="small auth-help">{t("Remembered it?")} <Link href="/login" className="link">{t("Log in")}</Link></p>
    </form>
  );
}

// Step 2 for a phone number: the code from the SMS and the new password. They are then logged in.
function CodeForm({ login, again, sending, askError }) {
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
      await send("/api/auth/reset-code", { login, code: form.code, password: form.password });
      startTransition(() => {
        router.replace("/account");
        router.refresh();
      });
    } catch (err) {
      setError(t(err.message));
      setBusy(false);
    }
  }

  return (
    <form className="form auth-form" onSubmit={onSubmit} autoComplete="off">
      <p role="status">{t("If an account uses {phone}, we have sent it a 6-digit code by SMS. It works for 15 minutes.", { phone: login })}</p>
      <label>{t("Code from the SMS")}
        <input name="code" required inputMode="numeric" pattern="[0-9 ]{6,7}" maxLength={7} autoComplete="one-time-code" className="code-input" placeholder="123456" />
      </label>
      <PasswordField label={t("New password (at least 8 characters)")} isNew fresh meter />
      <PasswordField name="confirm" label={t("Confirm password")} isNew fresh matches="password" />
      {(error || askError) && <p className="form-error" role="alert">{error || askError}</p>}
      <button className="btn btn-gold btn-lg" disabled={busy}>{busy ? <><span className="btn-spinner" aria-hidden="true" />{t("Please wait…")}</> : t("Save and log in")}</button>
      <p className="small auth-help">
        {t("No code?")} <button type="button" className="text-btn link" onClick={again} disabled={sending}>{sending ? t("Please wait…") : t("Send a new code")}</button>
        {" · "}<ContactLink className="link" />
      </p>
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
