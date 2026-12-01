import AuthPage from "@/components/AuthPage";

export const metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage({ searchParams }) {
  return <AuthPage mode="login" searchParams={searchParams} />;
}
