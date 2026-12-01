import { site } from "@/lib/site";

export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/account", "/checkout", "/login", "/offline", "/register", "/track"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
