import BookingForm from "@/components/BookingForm";
import LoginPrompt from "@/components/LoginPrompt";
import PageHead from "@/components/PageHead";
import { getViewer } from "@/lib/accounts";
import { getServices, getSettings } from "@/lib/db";
import { kigaliDate } from "@/lib/format";

export const metadata = { title: "Book a service", description: "Choose a service, a day and a free time for our team to visit." };

export default async function BookPage({ searchParams }) {
  const [{ service }, all, settings, viewer] = await Promise.all([searchParams, getServices(), getSettings(), getViewer()]);
  const services = all.filter((s) => s.active);
  const chosen = services.find((s) => s.id === service);
  return (
    <>
      <PageHead title="Book a service" scene="pot">Send your request in three steps. Our team will contact you to confirm it.</PageHead>
      <section className="section-tight container">
        {settings.requireLogin && !viewer ? (
          <LoginPrompt title={chosen ? `Log in to book: ${chosen.name}` : "Log in to book"} next={chosen ? `/book?service=${chosen.id}` : "/book"}>
            Your account lets you follow your booking and change your plans. It is free and takes less than a minute.
          </LoginPrompt>
        ) : (
          <BookingForm key={chosen?.id || ""} services={services} initialService={chosen?.id || ""} today={kigaliDate()} lastDay={kigaliDate(settings.bookingWindowDays)} />
        )}
      </section>
    </>
  );
}
