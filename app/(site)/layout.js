import "./site.css";
import "../(account)/account.css";
import { CustomerSidebar } from "@/components/DashboardShell";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import Providers from "@/components/Providers";
import { getUser, getViewer } from "@/lib/accounts";
import { getCustomerRecords, getGallery, getSettings } from "@/lib/db";
import { site } from "@/lib/site";
import { unseen } from "@/lib/workflow";

export const dynamic = "force-dynamic";

async function customerSide() {
  const account = await getUser();
  const records = await getCustomerRecords(account.id);
  return {
    name: account.firstName ? `${account.firstName} ${account.lastName}`.trim() : account.name,
    phone: account.phone,
    counts: {
      orders: unseen(records.filter((r) => r.kind === "order"), account.ordersSeenAt),
      bookings: unseen(records.filter((r) => r.kind === "booking"), account.bookingsSeenAt),
    },
  };
}

export default async function SiteLayout({ children }) {
  const [settings, gallery, user] = await Promise.all([getSettings(), getGallery(), getViewer()]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportingGoodsStore",
    name: site.name,
    description: site.description,
    url: site.url,
    logo: `${site.url}/logo.png`,
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    paymentAccepted: "Mobile Money",
    address: {
      "@type": "PostalAddress",
      streetAddress: [settings.address, settings.landmark].filter(Boolean).join(", "),
      addressLocality: "Kigali",
      addressCountry: "RW",
    },
  };

  const page = (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer settings={settings} hasGallery={gallery.length > 0} />
    </>
  );
  // A logged-in customer keeps their side menu on every page.
  const side = user?.role === "customer" ? await customerSide() : null;

  return (
    <Providers settings={settings} user={user}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <a href="#main" className="skip-link">Skip to content</a>
      {side ? (
        <div className="acc acc-site">
          <CustomerSidebar {...side} />
          <div className="acc-main">{page}</div>
        </div>
      ) : page}
      <CartDrawer />
      <WhatsAppFloat />
    </Providers>
  );
}
