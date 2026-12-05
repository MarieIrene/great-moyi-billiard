import CatalogBrowser from "@/components/CatalogBrowser";
import PageHead from "@/components/PageHead";
import { getProducts } from "@/lib/db";
import { categories } from "@/lib/site";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return {
    title: t("Shop pool tables, coin systems and accessories"),
    description: t("Buy pool tables, Smart Pooltables, coin and MoMo systems, cue sticks and accessories in Rwanda."),
  };
}

export default async function ProductsPage({ searchParams }) {
  const [{ category }, t] = await Promise.all([searchParams, getT()]);
  const initial = categories.some((c) => c.id === category) ? category : "all";
  return (
    <>
      <PageHead title={t("Shop")} scene="rack" compact>{t("Pool tables, payment systems and accessories. We confirm stock before you pay.")}</PageHead>
      <section className="section-tight container">
        <CatalogBrowser key={initial} products={await getProducts()} initialCategory={initial} />
      </section>
    </>
  );
}
