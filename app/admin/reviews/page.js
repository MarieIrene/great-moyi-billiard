import ReviewsAdmin from "@/components/admin/ReviewsAdmin";
import { adminPage } from "@/lib/admin";
import { getReviews } from "@/lib/db";

export const metadata = { title: "Reviews" };

export default adminPage(async () => <ReviewsAdmin reviews={await getReviews()} />);
