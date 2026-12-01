import Link from "next/link";
import PageHead from "@/components/PageHead";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <>
      <PageHead title="Terms" scene="chalk" />
      <section className="section-tight container prose">
        <h2>Your account</h2>
        <p>Please use your own name and phone number, and keep your password private. We may block an account that is misused.</p>
        <h2>Orders</h2>
        <p>Sending an order is a request to buy. It is accepted when our team confirms the stock, the full price and the delivery. You pay nothing before that, and you can cancel online until we confirm it.</p>
        <h2>Prices and payment</h2>
        <p>Prices are in Rwandan francs. If a product shows a price range or “Price on request”, our team confirms the exact price. Please pay only with the details shown on your order or booking page or given by our team. We never ask for your MoMo PIN.</p>
        <h2>Delivery and installation</h2>
        <p>Delivery and installation are free in our service areas. For other places, we tell you the cost before you pay.</p>
        <h2>Bookings</h2>
        <p>A booking is final when our team confirms it. If the date no longer suits you, cancel it online or contact us. We tell you any cost before work starts.</p>
        <h2>Guarantee</h2>
        <p>Every table includes a guarantee period. Our team tells you how long it lasts and what it covers for your model. Please ask for this in writing.</p>
        <h2>Help</h2>
        <p>If something is not right, please <Link href="/contact" className="link">contact us</Link> and give your reference.</p>
      </section>
    </>
  );
}
