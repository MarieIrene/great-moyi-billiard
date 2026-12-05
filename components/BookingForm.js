"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSettings, useUser } from "./Providers";
import Calendar from "./Calendar";
import ContactFields from "./ContactFields";
import ServiceIcon from "./ServiceIcon";
import { useLang, useT } from "./Prefs";
import { rememberRef, send } from "@/lib/client";
import { formatDay, formatRWF } from "@/lib/format";

export default function BookingForm({ services, initialService, today, lastDay }) {
  const t = useT();
  const lang = useLang();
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
      .catch((err) => current && setSlotError(t(err.message)));
    return () => {
      current = false;
    };
  }, [date, reload]);

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (!service) return setError(t("Please choose a service"));
    if (!date || !time) return setError(t("Please choose a date and a time"));
    setState("sending");
    setError("");
    try {
      const { ref } = await send("/api/bookings", { ...form, serviceId, date, time });
      if (user?.role !== "customer") rememberRef(ref, form.phone); // customers find it in their account
      router.push(`/book?tab=track&ref=${ref}&new=1`);
    } catch (err) {
      setError(t(err.message));
      setState("idle");
      setTime("");
      setReload((n) => n + 1); // the time may have just been taken
    }
  }

  const free = slots?.filter((s) => s.left > 0) || [];

  return (
    <form className="form booking" onSubmit={onSubmit}>
      <fieldset className="service-pick">
        <legend><h2>{t("1. What do you need?")}</h2></legend>
        <div>
          {services.map((s) => (
            <label key={s.id}>
              <input type="radio" name="serviceId" checked={serviceId === s.id} onChange={() => setServiceId(s.id)} />
              <span className="service-option">
                <ServiceIcon name={s.icon} />
                <b>{s.name}</b>
                <span className="small muted">{[s.price != null && t("From {price}", { price: formatRWF(s.price) }), s.duration].filter(Boolean).join(" · ") || s.summary}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section>
        <h2>{t("2. When suits you?")}</h2>
        <div className="when">
          <Calendar value={date} min={today} max={lastDay} closed={settings.blockedDates} onChange={(d) => { setDate(d); setTime(""); }} />
          <div aria-live="polite">
            {!date && <p className="muted">{t("Choose a day to see the free times.")}</p>}
            {date && <p><b>{formatDay(date, { weekday: "long", day: "numeric", month: "long" }, lang)}</b></p>}
            {slotError && (
              <p className="form-error">{slotError} <button type="button" className="text-btn" onClick={() => setReload((n) => n + 1)}>{t("Try again")}</button></p>
            )}
            {date && !slots && !slotError && <p className="muted">{t("Checking free times…")}</p>}
            {slots && free.length === 0 && <p className="muted">{t("No free times on this day. Please choose another.")}</p>}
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
        <h2>{t("3. Your details")}</h2>
        <ContactFields />
        {service?.atShowroom ? (
          <p className="notice">{t("We will meet you at {place}.", { place: [settings.address, t(settings.landmark)].filter(Boolean).join(", ") })}</p>
        ) : (
          <label>{t("Where should we come?")}<input name="location" required maxLength={200} placeholder={t("District, sector and a nearby landmark")} /></label>
        )}
        <label>{t("Anything we should know? (optional)")}<textarea name="note" rows={3} maxLength={1000} placeholder={t("Table model and size, or what is wrong")} /></label>
      </section>

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="booking-submit">
        <p>
          {service && date && time ? (
            <><b>{service.name}</b><br />{t("{day} at {time}", { day: formatDay(date, undefined, lang), time })}</>
          ) : (
            <span className="muted">{t("Choose a service, a day and a time.")}</span>
          )}
        </p>
        <button className="btn btn-gold btn-lg" disabled={state === "sending"}>{state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />{t("Sending…")}</> : t("Send booking request")}</button>
      </div>
    </form>
  );
}
