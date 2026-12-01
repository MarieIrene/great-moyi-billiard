import Bookings from "@/components/admin/Bookings";
import { adminPage } from "@/lib/admin";
import { getBookings } from "@/lib/db";
import { kigaliDate } from "@/lib/format";

export const metadata = { title: "Bookings" };

export default adminPage(async ({ searchParams }) => {
  const { open = "", filter = "upcoming" } = await searchParams;
  return <Bookings key={open + filter} bookings={await getBookings()} today={kigaliDate()} initialOpen={open} initialFilter={open ? "all" : filter} />;
});
