import Link from "next/link";
import BilliardScene from "@/components/BilliardScene";
import { LogoImage } from "@/components/Logo";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="not-found">
      <LogoImage />
      <BilliardScene scene="pot" />
      <h1>We could not find that page</h1>
      <p>It may have moved, or the product may no longer be listed.</p>
      <div className="actions">
        <Link href="/" className="btn btn-gold">Go to the home page</Link>
        <Link href="/products" className="btn btn-line">Open the shop</Link>
      </div>
    </main>
  );
}
