import { AuthShell } from "@/components/AuthPage";
import { ResetForm } from "@/components/PasswordReset";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Choose a new password"), robots: { index: false }, referrer: "no-referrer" };
}

export default async function ResetPasswordPage({ searchParams }) {
  const [{ token }, t] = await Promise.all([searchParams, getT()]);
  return (
    <AuthShell title={t("Choose a new password")} intro={t("Choose a password you have not used here before.")}>
      <ResetForm token={typeof token === "string" ? token : ""} />
    </AuthShell>
  );
}
