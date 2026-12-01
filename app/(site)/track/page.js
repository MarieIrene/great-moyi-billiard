import PageHead from "@/components/PageHead";
import TrackClient from "@/components/TrackClient";

export const metadata = { title: "Track an order or booking", robots: { index: false } };

export default async function TrackPage({ searchParams }) {
  const sp = await searchParams;
  const ref = /^GM[OB]-[A-Z0-9]{6}$/.test(sp.ref || "") ? sp.ref : "";
  return (
    <>
      <PageHead title="Track an order or booking" scene="break">See where things stand, pay once it is confirmed, or cancel.</PageHead>
      <section className="section-tight container"><TrackClient key={ref} initialRef={ref} isNew={sp.new === "1"} /></section>
    </>
  );
}
