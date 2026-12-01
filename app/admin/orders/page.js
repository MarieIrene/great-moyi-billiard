import Orders from "@/components/admin/Orders";
import { adminPage } from "@/lib/admin";
import { getOrders } from "@/lib/db";

export const metadata = { title: "Orders" };

export default adminPage(async ({ searchParams }) => {
  const { open = "", filter = "all" } = await searchParams;
  return <Orders key={open + filter} orders={await getOrders()} initialOpen={open} initialFilter={filter} />;
});
