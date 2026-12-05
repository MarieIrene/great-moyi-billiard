import Link from "next/link";
import { FiCalendar, FiMapPin } from "react-icons/fi";
import BookingForm from "@/components/BookingForm";
import LoginPrompt from "@/components/LoginPrompt";
import PageHead from "@/components/PageHead";
import TrackClient from "@/components/TrackClient";
import { getViewer } from "@/lib/accounts";
import { getServices, getSettings } from "@/lib/db";
import { kigaliDate } from "@/lib/format";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata({ searchParams }) {
  const [{ tab }, t] = await Promise.all([searchParams, getT()]);
  if (tab === "track") return { title: t("Track an order or booking"), robots: { index: false } };
  return {
    title: t("Book a service"),
    description: t("Choose a service, a day and a free time for our team to visit."),
  };
}

// Booking and tracking live together: one tab to book a visit, one to follow
// an order or booking with its reference.
export default async function BookPage({ searchParams }) {
  const [sp, all, settings, viewer, t] = await Promise.all([searchParams, getServices(), getSettings(), getViewer(), getT()]);
  const tracking = sp.tab === "track";
  const services = all.filter((s) => s.active);
  const chosen = services.find((s) => s.id === sp.service);
  const ref = /^GM[OB]-[A-Z0-9]{6}$/.test(sp.ref || "") ? sp.ref : "";
  return (
    <>
      <PageHead title={tracking ? t("Track an order or booking") : t("Book a service")} scene={tracking ? "break" : "pot"}>
        {tracking ? t("See where things stand, pay once it is confirmed, or cancel.") : t("Send your request in three steps. Our team will contact you to confirm it.")}
      </PageHead>
      <section className="section-tight container">
        <nav className="book-tabs" aria-label={t("Bookings")}>
          <Link href="/book" aria-current={tracking ? undefined : "page"}><FiCalendar aria-hidden="true" /> {t("Book a service")}</Link>
          <Link href="/book?tab=track" aria-current={tracking ? "page" : undefined}><FiMapPin aria-hidden="true" /> {t("Track an order or booking")}</Link>
        </nav>
        {tracking ? (
          <TrackClient key={ref} initialRef={ref} isNew={sp.new === "1"} />
        ) : settings.requireLogin && !viewer ? (
          <LoginPrompt title={chosen ? t("Log in to book: {name}", { name: chosen.name }) : t("Log in to book")} next={chosen ? `/book?service=${chosen.id}` : "/book"}>
            {t("Your account lets you follow your booking and change your plans. It is free and takes less than a minute.")}
          </LoginPrompt>
        ) : (
          <BookingForm key={chosen?.id || ""} services={services} initialService={chosen?.id || ""} today={kigaliDate()} lastDay={kigaliDate(settings.bookingWindowDays)} />
        )}
      </section>
    </>
  );
}
