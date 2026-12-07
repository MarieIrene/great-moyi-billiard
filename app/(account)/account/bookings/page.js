import Link from "next/link";
import RecordList from "../records";
import { loadAccount } from "../data";
import { getLang, getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("My bookings"), robots: { index: false } };
}

export default async function BookingsPage() {
  const [{ bookings, user }, t, lang] = await Promise.all([loadAccount(), getT(), getLang()]);
  return (
    <div className="acc-page">
      <div className="acc-hello">
        <div><h1>{t("My bookings")}</h1><p>{t("Visits from our team: delivery, installation, repairs and more.")}</p></div>
        <div className="actions">
          <Link href="/book" className="btn btn-gold">{t("Book a service")}</Link>
          <Link href="/book?tab=track" className="btn btn-line">{t("Track an order or booking")}</Link>
        </div>
      </div>
      {bookings.length === 0 ? <p className="notice">{t("You have no bookings yet.")}</p> : <RecordList list={bookings} t={t} lang={lang} seenAt={user.bookingsSeenAt || null} />}
    </div>
  );
}
