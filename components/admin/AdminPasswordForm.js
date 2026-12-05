"use client";
import { useState } from "react";
import { PasswordField } from "../AuthForm";
import { send } from "@/lib/client";

export default function AdminPasswordForm() {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState("sending");
    setError("");
    try {
      await send("/api/admin/profile", Object.fromEntries(new FormData(form)));
      form.reset();
      setState("done");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <PasswordField name="current" label="Current password" />
      <PasswordField name="next" label="New password (at least 8 characters)" isNew fresh meter />
      <PasswordField name="confirm" label="Type the new password again" isNew fresh matches="next" />
      {error && <p className="form-error" role="alert">{error}</p>}
      {state === "done" && <p className="notice notice-ok" role="status">Password changed. You stay logged in here; other devices are logged out.</p>}
      <button className="btn btn-gold" disabled={state === "sending"}>
        {state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />Please wait…</> : "Change password"}
      </button>
    </form>
  );
}
