import Link from "next/link";
import { FiLock } from "react-icons/fi";

export default function LoginPrompt({ title, next, children }) {
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <div className="login-prompt">
      <FiLock aria-hidden="true" />
      <h2>{title}</h2>
      <p>{children}</p>
      <div className="actions">
        <Link href={`/login${query}`} className="btn btn-gold btn-lg">Log in</Link>
        <Link href={`/register${query}`} className="btn btn-line btn-lg">Create account</Link>
      </div>
    </div>
  );
}
