import { cache } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/accounts";
import { isAdmin } from "@/lib/auth";
import { getCustomerRecords } from "@/lib/db";

// The logged-in customer and everything in their account. The layout and the page
// share one read per request. Guests go to the login page.
export const loadAccount = cache(async () => {
  const user = await getUser();
  if (!user) redirect((await isAdmin()) ? "/admin" : "/login?next=/account");
  const records = await getCustomerRecords(user.id);
  const isOpen = (r) => !["completed", "cancelled"].includes(r.status);
  const orders = records.filter((r) => r.kind === "order");
  const bookings = records.filter((r) => r.kind === "booking");
  return {
    user,
    name: user.firstName ? `${user.firstName} ${user.lastName}`.trim() : user.name,
    firstName: user.firstName || user.name.split(" ")[0],
    records,
    orders,
    bookings,
    isOpen,
    toPay: records.filter((r) => r.canPay && r.paymentStatus === "unpaid"),
  };
});
