import PageHead from "@/components/PageHead";
import TableDesigner from "@/components/TableDesigner";
import { getProducts } from "@/lib/db";

export const metadata = { title: "Design a pool table", description: "Choose the size, cloth colour and payment system, add your name and ask for a price." };

export default async function CustomizePage({ searchParams }) {
  const [{ cloth, name }, products] = await Promise.all([searchParams, getProducts()]);
  return (
    <>
      <PageHead title="Design a table" scene="chalk">Choose your options, watch the preview change, then ask us for a price.</PageHead>
      <section className="section-tight container">
        <TableDesigner
          tables={products.filter((p) => p.category === "tables")}
          initialCloth={cloth === "gold" ? "gold" : "dark"}
          initialName={typeof name === "string" ? name.slice(0, 18) : ""}
        />
      </section>
    </>
  );
}
