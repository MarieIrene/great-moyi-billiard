import AuthPage from "@/components/AuthPage";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Sign up"), robots: { index: false } };
}

export default function Page({ searchParams }) {
  return <AuthPage mode="register" searchParams={searchParams} />;
}
