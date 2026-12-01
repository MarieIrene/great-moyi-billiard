"use client";
import { useState } from "react";
import ContactFields from "./ContactFields";
import { send } from "@/lib/client";

export default function ContactForm() {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setError("");
    try {
      await send("/api/messages", { ...form, type: "question" });
      setState("sent");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="notice notice-ok" role="status">
        <p><b>Message sent.</b> Our team will contact you on the number you gave.</p>
        <button className="text-btn" onClick={() => setState("idle")}>Send another message</button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <h2>Send us a message</h2>
      <ContactFields />
      <label>Message<textarea name="message" rows={5} required maxLength={1500} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-gold" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
