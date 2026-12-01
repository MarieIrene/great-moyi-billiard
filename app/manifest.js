import { PRIMARY, site } from "@/lib/site";

export default function manifest() {
  const icon = (src, sizes, purpose = "any") => ({ src: `/icons/${src}`, sizes, type: "image/png", purpose });
  return {
    id: "/",
    name: site.shortName,
    short_name: "Moyi Billiards",
    description: "Buy pool tables, book our team and follow your orders.",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: PRIMARY,
    theme_color: PRIMARY,
    categories: ["shopping", "sports"],
    icons: [icon("icon-192.png", "192x192"), icon("icon-512.png", "512x512"), icon("maskable-512.png", "512x512", "maskable")],
    shortcuts: [
      { name: "Shop", url: "/products" },
      { name: "Book a service", url: "/book" },
      { name: "My account", url: "/account" },
    ],
  };
}
