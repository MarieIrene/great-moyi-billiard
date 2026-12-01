"use client";
import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { send } from "@/lib/client";

export function Stars({ rating }) {
  return (
    <span className="stars" role="img" aria-label={`${rating} out of 5`}>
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
  const [rating, setRating] = useState(0);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    if (!rating) return setError("Please choose a rating");
    setState("sending");
    setError("");
    try {
      await send("/api/reviews", { ...form, rating, productId });
      setState("sent");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  if (state === "sent") return <p className="notice notice-ok" role="status">Thank you. Your review will appear after our team has checked it.</p>;

  return (
    <form className="form" onSubmit={onSubmit}>
      <fieldset className="rate">
        <legend>Your rating</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n}>
            <input type="radio" name="stars" checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} out of 5`} />
            <FaStar className={n <= rating ? "on" : ""} />
          </label>
        ))}
      </fieldset>
      <label>Your name<input name="name" required maxLength={80} autoComplete="name" /></label>
      <label>Your review<textarea name="text" required minLength={5} maxLength={800} rows={4} /></label>
      <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-ink" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send review"}</button>
    </form>
  );
}
