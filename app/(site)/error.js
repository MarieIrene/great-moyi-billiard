"use client";
import ContactLink from "@/components/ContactLink";
import { useT } from "@/components/Prefs";

export default function SiteError({ reset }) {
  const t = useT();
  return (
    <div className="container empty">
      <h1>{t("Something went wrong")}</h1>
      <p>{t("Please try again. If it keeps happening, let us know.")}</p>
      <div className="actions">
        <button className="btn btn-ink" onClick={reset}>{t("Try again")}</button>
        <ContactLink />
      </div>
    </div>
  );
}
