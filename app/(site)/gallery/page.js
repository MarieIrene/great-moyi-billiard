import Image from "next/image";
import PageHead from "@/components/PageHead";
import { getGallery } from "@/lib/db";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Gallery") };
}

export default async function GalleryPage() {
  const [photos, t] = await Promise.all([getGallery(), getT()]);
  return (
    <>
      <PageHead title={t("Gallery")} scene="rack">{t("Our tables and our work.")}</PageHead>
      <section className="section-tight container">
        {photos.length === 0 && <p className="muted">{t("Photos are coming soon.")}</p>}
        <div className="gallery">
          {photos.map((p) => (
            <figure key={p.id}>
              <Image src={p.image} alt={p.caption} width={900} height={675} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 400px" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
