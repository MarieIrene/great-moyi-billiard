"use client";
import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { send } from "@/lib/client";
import { useT } from "./Prefs";

export function Stars({ rating }) {
  const t = useT();
  return (
    <span className="stars" role="img" aria-label={t("{n} out of 5", { n: rating })}>
      {[1, 2, 3, 4, 5].map((n) => <FaStar key={n} className={n <= rating ? "on" : ""} />)}
    </span>
  );
}

export function ReviewList({ reviews }) {
  return (
    <div className="reviews">
      {reviews.map((r) => (
        <figure key={r.id} className="review">
          <Stars rating={r.rating} />
          <blockquote>{r.text}</blockquote>
          <figcaption>{r.name}{r.productName && <span className="muted">, {r.productName}</span>}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function ReviewForm({ productId = "" }) {
  const t = useT();
  const [rating, setRating] = useState(0);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (!rating) return setError(t("Please choose a rating"));
    setState("sending");
    setError("");
    try {
      await send("/api/reviews", { ...form, rating, productId });
      setState("sent");
    } catch (err) {
      setError(t(err.message));
      setState("idle");
    }
  }

  if (state === "sent") return <p className="notice notice-ok" role="status">{t("Thank you. Your review will appear after our team has checked it.")}</p>;

  return (
    <form className="form" onSubmit={onSubmit}>
      <fieldset className="rate">
        <legend>{t("Your rating")}</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n}>
            <input type="radio" name="stars" checked={rating === n} onChange={() => setRating(n)} aria-label={t("{n} out of 5", { n })} />
            <FaStar className={n <= rating ? "on" : ""} />
          </label>
        ))}
      </fieldset>
      <label>{t("Your name")}<input name="name" required maxLength={80} autoComplete="name" /></label>
      <label>{t("Your review")}<textarea name="text" required minLength={5} maxLength={800} rows={4} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-ink" disabled={state === "sending"}>{state === "sending" ? <><span className="btn-spinner" aria-hidden="true" />{t("Sending…")}</> : t("Send review")}</button>
    </form>
  );
}
