import { getProducts } from "@/lib/db";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const pages = ["", "/products", "/services", "/book", "/customize", "/about", "/faq", "/reviews", "/contact"];
  const products = (await getProducts()).map((p) => `/products/${p.id}`);
  return [...pages, ...products].map((path) => ({ url: `${site.url}${path}`, changeFrequency: "weekly" }));
}
