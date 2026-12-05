import { redirect } from "next/navigation";

// Tracking now lives in the booking page. Old links, including ones sent on
// WhatsApp, still work and keep their reference.
export default async function TrackPage({ searchParams }) {
  const sp = await searchParams;
  const q = new URLSearchParams({ tab: "track" });
  if (/^GM[OB]-[A-Z0-9]{6}$/.test(sp.ref || "")) q.set("ref", sp.ref);
  if (sp.new === "1") q.set("new", "1");
  redirect(`/book?${q}`);
}
