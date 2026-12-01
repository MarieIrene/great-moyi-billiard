import Customers from "@/components/admin/Customers";
import { getAccounts } from "@/lib/accounts";
import { adminPage, buildCustomers } from "@/lib/admin";
import { getBookings, getMessages, getOrders } from "@/lib/db";

export const metadata = { title: "Customers" };

export default adminPage(async () => {
  const data = await Promise.all([getOrders(), getBookings(), getMessages(), getAccounts()]);
  return <Customers customers={buildCustomers(...data)} />;
});
