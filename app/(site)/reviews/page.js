import PageHead from "@/components/PageHead";
import { ReviewForm, ReviewList } from "@/components/Reviews";
import { getPublicReviews } from "@/lib/db";

export const metadata = { title: "Customer reviews" };

export default async function ReviewsPage() {
  const reviews = await getPublicReviews();
  return (
    <>
      <PageHead title="Reviews" scene="pot">Share your experience with our tables and our team.</PageHead>
      <section className="section-tight container two-col">
        <div>
          {reviews.length > 0 ? <ReviewList reviews={reviews} /> : <p className="muted">No reviews yet. You can write the first one.</p>}
        </div>
        <div><h2>Write a review</h2><ReviewForm /></div>
      </section>
    </>
  );
}
