import "./site.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import Providers from "@/components/Providers";
import { getViewer } from "@/lib/accounts";
import { getGallery, getSettings } from "@/lib/db";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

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

  return (
    <Providers settings={settings} user={user}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer settings={settings} hasGallery={gallery.length > 0} />
      <CartDrawer />
      <WhatsAppFloat />
    </Providers>
  );
}
