import PageHead from "@/components/PageHead";
import { getGallery } from "@/lib/db";

export const metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const photos = await getGallery();
  return (
    <>
      <PageHead title="Gallery" scene="rack">Our tables and our work.</PageHead>
      <section className="section-tight container">
        {photos.length === 0 && <p className="muted">Photos are coming soon.</p>}
        <div className="gallery">
          {photos.map((p) => (
            <figure key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.caption} loading="lazy" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
