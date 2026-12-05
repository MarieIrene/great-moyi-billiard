import Link from "next/link";
import PageHead from "@/components/PageHead";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Privacy") };
}

export default async function PrivacyPage() {
  const t = await getT();
  return (
    <>
      <PageHead title={t("Privacy")} scene="chalk" />
      <section className="section-tight container prose">
        <h2>{t("What we collect")}</h2>
        <p>When you order, book, ask for a price or send a message, we keep what you type in the form. This includes your name and phone number, and may include your email, address and notes. If you pay, we also keep the MoMo transaction ID you send us. We never ask for your MoMo PIN.</p>
        <p>If you sign up, we keep your name, phone number, email if you add one, and the orders and bookings linked to it. Your password is stored in a scrambled form, so our team cannot read it.</p>
        <p>When you write a review, your name, rating and words can appear on this website after our team has checked them.</p>
        <h2>{t("How we use it")}</h2>
        <p>We use it to answer you, deliver your order, carry out your booking and keep records of payments.</p>
        <h2>{t("What stays on your device")}</h2>
        <p>When you log in, one cookie keeps you logged in for up to 30 days. Two more cookies remember your language and whether you chose light or dark mode. Log out when you finish on a shared phone or computer.</p>
        <p>Your browser remembers your cart. If you order, book or track something without an account, it also remembers the reference and phone number. If you install the app, only a “no internet” page with our phone number and logo is saved for use offline. You can remove all of this by clearing this website&apos;s data in your browser.</p>
        <h2>{t("Other services")}</h2>
        <p>The map on our contact page comes from Google Maps. WhatsApp opens only if you choose it. Each has its own privacy policy.</p>
        <h2>{t("Your information")}</h2>
        <p>To see, correct or delete your information, please <Link href="/contact" className="link">contact us</Link>. We may need to keep some payment records.</p>
      </section>
    </>
  );
}
