import { AuthShell } from "@/components/AuthPage";
import { ForgotForm } from "@/components/PasswordReset";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Forgot your password?"), robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const t = await getT();
  return (
    <AuthShell
      title={t("Forgot your password?")}
      intro={t("Enter the phone number or email of your account. We will send you a link to choose a new password.")}
    >
      <ForgotForm />
    </AuthShell>
  );
}
