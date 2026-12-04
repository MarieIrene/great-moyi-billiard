import CatalogBrowser from "@/components/CatalogBrowser";
import PageHead from "@/components/PageHead";
import { getProducts } from "@/lib/db";
import { categories } from "@/lib/site";

export const metadata = {
  title: "Shop pool tables, coin systems and accessories",
  description: "Buy pool tables, Smart Pooltables, coin and MoMo systems, cue sticks and accessories in Rwanda.",
};

export default async function ProductsPage({ searchParams }) {
  const { category } = await searchParams;
  const initial = categories.some((c) => c.id === category) ? category : "all";
  return (
    <>
      <PageHead title="Shop" scene="rack">Pool tables, payment systems and accessories. We confirm stock before you pay.</PageHead>
      <section className="section-tight container">
        <CatalogBrowser key={initial} products={await getProducts()} initialCategory={initial} />
      </section>
    </>
  );
}
