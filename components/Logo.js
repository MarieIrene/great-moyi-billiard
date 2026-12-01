import Link from "next/link";

// The company logo. Its background is transparent, so always place it on the primary colour.
export function LogoImage({ className = "" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.webp" alt="Moyi Billiards" width="756" height="578" className={`logo-image ${className}`} />;
}

export default function Logo({ href = "/", className = "" }) {
  return (
    <Link href={href} className={`logo ${className}`}>
      <LogoImage />
    </Link>
  );
}
