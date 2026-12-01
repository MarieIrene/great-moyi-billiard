import { createReview } from "@/lib/db";
import { handlePublicForm } from "@/lib/api";

export const POST = (request) => handlePublicForm(request, "reviews", 5, createReview);
