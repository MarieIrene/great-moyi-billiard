import AuthPage from "@/components/AuthPage";

export const metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage({ searchParams }) {
  return <AuthPage mode="register" searchParams={searchParams} />;
}
