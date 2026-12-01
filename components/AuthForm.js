"use client";
import { useState } from "react";
import Link from "next/link";
import { FiEye, FiEyeOff } from "react-icons/fi";
import ContactFields from "./ContactFields";
import ContactLink from "./ContactLink";
import { send } from "@/lib/client";

export function PasswordField({ label = "Password", name = "password", isNew = false }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password">
      <label>{label}
        <input name={name} type={show ? "text" : "password"} required minLength={isNew ? 8 : undefined} maxLength={100} autoComplete={isNew ? "new-password" : "current-password"} />
      </label>
      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={`Show ${label.toLowerCase()}`}>{show ? <FiEyeOff /> : <FiEye />}</button>
    </div>
  );
}

// "mode" is login, register or staff. "next" is the page to open afterwards.
export default function AuthForm({ mode = "login", next = "" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isNew = mode === "register";
  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const { role } = await send(`/api/auth/${isNew ? "register" : "login"}`, { ...form, staff: mode === "staff" });
      // A full page load, so nothing from before the login stays on screen.
      if (role === "admin") window.location.assign(mode === "staff" ? window.location.href : "/admin");
      else window.location.assign(next || "/account");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="form auth-form" onSubmit={onSubmit}>
      {mode === "staff" ? <h1>Staff login</h1> : (
        <nav className="auth-tabs" aria-label="Account">
          <Link href={`/login${query}`} replace aria-current={isNew ? undefined : "page"}>Log in</Link>
          <Link href={`/register${query}`} replace aria-current={isNew ? "page" : undefined}>Create account</Link>
        </nav>
      )}
      {isNew && <ContactFields />}
      {mode === "login" && <label>Phone number or email<input name="login" required maxLength={120} autoComplete="username" /></label>}
      {mode === "staff" && <label>Email<input name="login" type="email" required maxLength={120} autoComplete="username" /></label>}
      <PasswordField label={isNew ? "Password (at least 8 characters)" : "Password"} isNew={isNew} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-gold btn-lg" disabled={busy}>{busy ? "Please wait…" : isNew ? "Create account" : "Log in"}</button>
      {mode === "staff" && <Link href="/" className="link">Back to the website</Link>}
      {mode === "login" && (
        <p className="small auth-help">
          Forgot your password? Our team can give you a new one.{" "}
          <ContactLink className="link" text="Hello, I forgot the password for my Great Moyi Billiards account.">Ask on WhatsApp</ContactLink>
        </p>
      )}
      {isNew && <p className="small muted">By creating an account you accept our <Link href="/terms" className="link">terms</Link> and <Link href="/privacy" className="link">privacy</Link> page.</p>}
    </form>
  );
}
