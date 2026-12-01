"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSettings, useUser } from "./Providers";
import Calendar from "./Calendar";
import ContactFields from "./ContactFields";
import ServiceIcon from "./ServiceIcon";
import { rememberRef, send } from "@/lib/client";
import { formatDay, formatRWF } from "@/lib/format";

export default function BookingForm({ services, initialService, today, lastDay }) {
  const router = useRouter();
  const settings = useSettings();
  const user = useUser();
  const [serviceId, setServiceId] = useState(initialService);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState(null);
  const [slotError, setSlotError] = useState("");
  const [reload, setReload] = useState(0);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const service = services.find((s) => s.id === serviceId);

  useEffect(() => {
    if (!date) return;
    let current = true; // ignore a slow reply for a day that is no longer selected
    setSlots(null);
    setSlotError("");
    send(`/api/availability?date=${date}`, null, "GET")
      .then((data) => current && setSlots(data.slots))
      .catch((err) => current && setSlotError(err.message));
    return () => {
      current = false;
    };
  }, [date, reload]);

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (!service) return setError("Please choose a service");
    if (!date || !time) return setError("Please choose a date and a time");
    setState("sending");
    setError("");
    try {
      const { ref } = await send("/api/bookings", { ...form, serviceId, date, time });
      if (user?.role !== "customer") rememberRef(ref, form.phone); // customers find it in their account
      router.push(`/track?ref=${ref}&new=1`);
    } catch (err) {
      setError(err.message);
      setState("idle");
      setTime("");
      setReload((n) => n + 1); // the time may have just been taken
    }
  }

  const free = slots?.filter((s) => s.left > 0) || [];

  return (
    <form className="form booking" onSubmit={onSubmit}>
      <fieldset className="service-pick">
        <legend><h2>1. What do you need?</h2></legend>
        <div>
          {services.map((s) => (
            <label key={s.id}>
              <input type="radio" name="serviceId" checked={serviceId === s.id} onChange={() => setServiceId(s.id)} />
              <span className="service-option">
                <ServiceIcon name={s.icon} />
                <b>{s.name}</b>
                <span className="small muted">{[s.price != null && `From ${formatRWF(s.price)}`, s.duration].filter(Boolean).join(" · ") || s.summary}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section>
        <h2>2. When suits you?</h2>
        <div className="when">
          <Calendar value={date} min={today} max={lastDay} closed={settings.blockedDates} onChange={(d) => { setDate(d); setTime(""); }} />
          <div aria-live="polite">
            {!date && <p className="muted">Choose a day to see the free times.</p>}
            {date && <p><b>{formatDay(date, { weekday: "long", day: "numeric", month: "long" })}</b></p>}
            {slotError && (
              <p className="form-error">{slotError} <button type="button" className="text-btn" onClick={() => setReload((n) => n + 1)}>Try again</button></p>
            )}
            {date && !slots && !slotError && <p className="muted">Checking free times…</p>}
            {slots && free.length === 0 && <p className="muted">No free times on this day. Please choose another.</p>}
            {free.length > 0 && (
              <div className="slots">
                {slots.map((s) => (
                  <button key={s.time} type="button" disabled={!s.left} aria-pressed={time === s.time} onClick={() => setTime(s.time)}>{s.time}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="form">
        <h2>3. Your details</h2>
        <ContactFields />
        {service?.atShowroom ? (
          <p className="notice">We will meet you at {[settings.address, settings.landmark].filter(Boolean).join(", ")}.</p>
        ) : (
          <label>Where should we come?<input name="location" required maxLength={200} placeholder="District, sector and a nearby landmark" /></label>
        )}
        <label>Anything we should know? (optional)<textarea name="note" rows={3} maxLength={1000} placeholder="Table model and size, or what is wrong" /></label>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="booking-submit">
        <p>
          {service && date && time ? (
            <><b>{service.name}</b><br />{formatDay(date)} at {time}</>
          ) : (
            <span className="muted">Choose a service, a day and a time.</span>
          )}
        </p>
        <button className="btn btn-gold btn-lg" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send booking request"}</button>
      </div>
    </form>
  );
}
