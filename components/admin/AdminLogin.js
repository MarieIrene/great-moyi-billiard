import AuthForm from "../AuthForm";
import { LogoImage } from "../Logo";

export default function AdminLogin() {
  return (
    <main className="login">
      <LogoImage className="login-logo" />
      <AuthForm mode="staff" />
    </main>
  );
}
