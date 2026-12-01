import { createBooking } from "@/lib/db";
import { handlePublicForm } from "@/lib/api";

export const POST = (request) => handlePublicForm(request, "bookings", 10, createBooking, { needsLogin: true });
