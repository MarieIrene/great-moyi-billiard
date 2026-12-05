import Link from "next/link";
import BilliardScene from "@/components/BilliardScene";
import { LogoImage } from "@/components/Logo";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Page not found") };
}

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="not-found">
      <LogoImage />
      <BilliardScene scene="pot" />
      <h1>{t("We could not find that page")}</h1>
      <p>{t("It may have moved, or the product may no longer be listed.")}</p>
      <div className="actions">
        <Link href="/" className="btn btn-gold">{t("Go to the home page")}</Link>
        <Link href="/products" className="btn btn-line">{t("Open the shop")}</Link>
      </div>
    </main>
  );
}
