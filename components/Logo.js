import Link from "next/link";

// The company logo, made for white and light backgrounds.
// (public/logo-on-dark.webp is the version for dark areas, such as the pool table cloth.)
// Both versions are in the page; CSS shows the one that suits the light or dark theme.
export function LogoImage({ className = "" }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-sm.webp" alt="Moyi Billiards" width="300" height="229" className={`logo-image logo-for-light ${className}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-on-dark-sm.webp" alt="Moyi Billiards" width="300" height="229" className={`logo-image logo-for-dark ${className}`} />
    </>
  );
}

export default function Logo({ href = "/", className = "" }) {
  return (
    <Link href={href} className={`logo ${className}`}>
      <LogoImage />
    </Link>
  );
}
