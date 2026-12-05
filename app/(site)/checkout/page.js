import CheckoutForm from "@/components/CheckoutForm";
import PageHead from "@/components/PageHead";
import { getProducts } from "@/lib/db";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return {
    title: t("Send your order"),
    robots: { index: false },
  };
}

export default async function CheckoutPage() {
  const [products, t] = await Promise.all([getProducts(), getT()]);
  return (
    <>
      <PageHead title={t("Send your order")} scene="pot">{t("We confirm stock, price and delivery with you before you pay.")}</PageHead>
      <section className="section-tight container"><CheckoutForm products={products} /></section>
    </>
  );
}
