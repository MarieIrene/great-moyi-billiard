"use client";
import { useState } from "react";
import { Feedback, PageTitle, useAction } from "./ui";

const SECTIONS = [
  ["Contact", "Customers see this on the website. Anything you leave empty stays hidden.", [
    ["phone", "Phone number"],
    ["whatsapp", "WhatsApp number"],
    ["email", "Email"],
    ["hours", "Opening hours"],
    ["address", "Address"],
    ["landmark", "Nearby landmark"],
    ["mapQuery", "Place to show on the map"],
    ["announcement", "Message at the top of the website"],
  ]],
  ["MoMo payment", "Customers see this on the Track page after you confirm their order or booking.", [
    ["momoCode", "MoMo number or merchant code"],
    ["momoName", "Name customers see when they pay"],
  ]],
  ["Booking times", "Choose when customers can book your team.", [
    ["slots", "Start times, separated by commas"],
    ["slotCapacity", "Bookings allowed at the same time", "number"],
    ["bookingWindowDays", "How many days ahead customers can book", "number"],
    ["blockedDates", "Closed days, separated by commas (for example 2027-01-01)"],
  ]],
  ["Social media", "Paste the full link, starting with https://", [
    ["facebook", "Facebook"],
    ["instagram", "Instagram"],
    ["tiktok", "TikTok"],
  ]],
];

const toForm = (s) => ({ ...s, slots: s.slots.join(", "), blockedDates: s.blockedDates.join(", ") });

export default function SettingsForm({ settings }) {
  const [form, setForm] = useState(toForm(settings));
  const { run, busy, error, done } = useAction();

  async function onSubmit(e) {
    e.preventDefault();
    const data = await run("/api/admin/settings", "PUT", form, "Settings saved");
    if (data) setForm(toForm(data.item));
  }

  return (
    <>
      <PageTitle title="Settings" />
      <form className="form settings" onSubmit={onSubmit}>
        {SECTIONS.map(([title, help, fields]) => (
          <section key={title} className="card form">
            <div><h2>{title}</h2><p className="muted">{help}</p></div>
            <div className="settings-grid">
              {fields.map(([key, label, type = "text"]) => (
                <label key={key}>{label}
                  <input type={type} min={type === "number" ? 1 : undefined} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}
            </div>
          </section>
        ))}
        <section className="card form">
          <div><h2>Customer accounts</h2><p className="muted">Everyone can look around, design a table and send messages without an account.</p></div>
          <label className="check">
            <input type="checkbox" checked={form.requireLogin} onChange={(e) => setForm({ ...form, requireLogin: e.target.checked })} />
            Customers must log in to order or book
          </label>
        </section>
        <div className="settings-save">
          <button className="btn btn-gold" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
          <Feedback error={error} done={done} />
        </div>
      </form>
    </>
  );
}
