"use client";
import ContactLink from "@/components/ContactLink";

export default function SiteError({ reset }) {
  return (
    <div className="container empty">
      <h1>Something went wrong</h1>
      <p>Please try again. If it keeps happening, let us know.</p>
      <div className="actions">
        <button className="btn btn-ink" onClick={reset}>Try again</button>
        <ContactLink text="Hello, your website is showing an error." />
      </div>
    </div>
  );
}
