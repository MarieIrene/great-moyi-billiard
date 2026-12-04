import Link from "next/link";

// The company logo, made for white and light backgrounds.
// (public/logo-on-dark.webp is the version for dark areas, such as the pool table cloth.)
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
