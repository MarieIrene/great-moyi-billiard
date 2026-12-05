import { FiCalendar, FiMail, FiPhone, FiShoppingBag } from "react-icons/fi";
import AccountForms from "@/components/AccountForms";
import { loadAccount } from "../data";
import { formatDay, kigaliDate } from "@/lib/format";
import { getLang, getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("My profile"), robots: { index: false } };
}

// The customer's profile: who they are, their details and their password.
export default async function ProfilePage() {
  const [{ user, name, orders, bookings }, t, lang] = await Promise.all([loadAccount(), getT(), getLang()]);
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return (
    <div className="acc-page">
      <section className="acc-profile">
        <span className="acc-profile-avatar" aria-hidden="true">{initials}</span>
        <div>
          <h1>{name}</h1>
          <ul>
            <li><FiPhone aria-hidden="true" /> +{user.phone}</li>
            <li><FiMail aria-hidden="true" /> {user.email || t("No email added")}</li>
            {user.createdAt && <li><FiCalendar aria-hidden="true" /> {t("Member since {date}", { date: formatDay(kigaliDate(0, Date.parse(user.createdAt)), { day: "numeric", month: "long", year: "numeric" }, lang) })}</li>}
            <li><FiShoppingBag aria-hidden="true" /> {t("{orders} orders, {bookings} bookings", { orders: orders.length, bookings: bookings.length })}</li>
          </ul>
        </div>
      </section>
      <div className="dash-forms">
        <AccountForms user={{ firstName: user.firstName, lastName: user.lastName, phone: user.phone, email: user.email }} />
      </div>
    </div>
  );
}
