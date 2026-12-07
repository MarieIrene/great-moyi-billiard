import "../(site)/site.css";
import "./account.css";
import DashboardShell from "@/components/DashboardShell";
import Providers from "@/components/Providers";
import { getViewer } from "@/lib/accounts";
import { getSettings } from "@/lib/db";
import { unseen } from "@/lib/workflow";
import { loadAccount } from "./account/data";

export const dynamic = "force-dynamic";

// The customer's own area: a side menu on the left on every page, and no shop header.
export default async function AccountLayout({ children }) {
  const [settings, viewer, account] = await Promise.all([getSettings(), getViewer(), loadAccount()]);
  const counts = {
    orders: unseen(account.orders, account.user.ordersSeenAt),
    bookings: unseen(account.bookings, account.user.bookingsSeenAt),
  };
  return (
    <Providers settings={settings} user={viewer}>
      <DashboardShell name={account.name} phone={account.user.phone} counts={counts}>{children}</DashboardShell>
    </Providers>
  );
}
