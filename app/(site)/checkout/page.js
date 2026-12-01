import CheckoutForm from "@/components/CheckoutForm";
import PageHead from "@/components/PageHead";
import { getProducts } from "@/lib/db";

export const metadata = { title: "Send your order", robots: { index: false } };

export default async function CheckoutPage() {
  return (
    <>
      <PageHead title="Send your order" scene="pot">We confirm stock, price and delivery with you before you pay.</PageHead>
      <section className="section-tight container"><CheckoutForm products={await getProducts()} /></section>
    </>
  );
}
