import "./admin.css";
import AdminLogin from "@/components/admin/AdminLogin";
import AdminShell from "@/components/admin/AdminShell";
import { getCounts } from "@/lib/admin";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }) {
  if (!(await isAdmin())) return <AdminLogin />;
  return <AdminShell counts={await getCounts()}>{children}</AdminShell>;
}
