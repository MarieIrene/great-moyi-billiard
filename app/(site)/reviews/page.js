import PageHead from "@/components/PageHead";
import { ReviewForm, ReviewList } from "@/components/Reviews";
import { getPublicReviews } from "@/lib/db";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Customer reviews") };
}

export default async function ReviewsPage() {
  const [reviews, t] = await Promise.all([getPublicReviews(), getT()]);
  return (
    <>
      <PageHead title={t("Reviews")} scene="pot">{t("Share your experience with our tables and our team.")}</PageHead>
      <section className="section-tight container two-col">
        <div>
          {reviews.length > 0 ? <ReviewList reviews={reviews} /> : <p className="muted">{t("No reviews yet. You can write the first one.")}</p>}
        </div>
        <div><h2>{t("Write a review")}</h2><ReviewForm /></div>
      </section>
    </>
  );
}
