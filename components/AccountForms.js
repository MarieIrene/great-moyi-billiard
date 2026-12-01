"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiLogOut } from "react-icons/fi";
import { PasswordField } from "./AuthForm";
import { logout, send } from "@/lib/client";

// Sends one account action, then shows the result under its form.
function AccountForm({ action, title, done, button, clear = false, className = "", children }) {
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
      setError(err.message);
      setState("idle");
    }
  }

  return (
    <form className={`form ${className}`} onSubmit={onSubmit}>
      <h2>{title}</h2>
      {children}
      {error && <p className="form-error" role="alert">{error}</p>}
      {state === "done" && <p className="notice notice-ok" role="status">{done}</p>}
      <button className="btn btn-ink" disabled={state === "sending"}>{state === "sending" ? "Please wait…" : button}</button>
    </form>
  );
}

export function ClaimForm() {
  return (
    <AccountForm action="claim" title="Add an earlier order or booking" done="Added to your account." button="Add to my account" clear className="account-card">
      <p className="muted">Did you order or book without this account? Use the reference and the phone number you gave then.</p>
      <div className="form-row">
        <label>Reference<input name="ref" required maxLength={20} placeholder="GMO-ABC234" autoComplete="off" /></label>
        <label>Phone number<input name="phone" type="tel" required maxLength={30} autoComplete="tel" /></label>
      </div>
    </AccountForm>
  );
}

export function LogoutButton() {
  return <button className="btn btn-line" onClick={() => logout("/")}><FiLogOut /> Log out</button>;
}

export default function AccountForms({ user }) {
  return (
    <>
      <AccountForm action="profile" title="My details" done="Your details are saved." button="Save details" className="account-card">
        <label>Full name<input name="name" required maxLength={100} defaultValue={user.name} autoComplete="name" /></label>
        <label>Phone number<input name="phone" type="tel" required maxLength={30} defaultValue={`+${user.phone}`} autoComplete="tel" /></label>
        <label>Email (optional)<input name="email" type="email" maxLength={120} defaultValue={user.email} autoComplete="email" /></label>
      </AccountForm>
      <AccountForm action="password" title="Change password" done="Password changed. Your other devices are logged out." button="Change password" clear className="account-card">
        <PasswordField name="current" label="Current password" />
        <PasswordField name="next" label="New password (at least 8 characters)" isNew />
      </AccountForm>
    </>
  );
}
