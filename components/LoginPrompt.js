"use client";
import Link from "next/link";
import { FiLock } from "react-icons/fi";
import { useT } from "./Prefs";

export default function LoginPrompt({ title, next, children }) {
  const t = useT();
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <div className="login-prompt">
      <FiLock aria-hidden="true" />
      <h2>{title}</h2>
      <p>{children}</p>
      <div className="actions">
        <Link href={`/login${query}`} className="btn btn-gold btn-lg">{t("Log in")}</Link>
        <Link href={`/register${query}`} className="btn btn-line btn-lg">{t("Sign up")}</Link>
      </div>
    </div>
  );
}
