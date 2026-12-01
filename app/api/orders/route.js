import { createOrder } from "@/lib/db";
import { handlePublicForm } from "@/lib/api";

export const POST = (request) => handlePublicForm(request, "orders", 10, createOrder, { needsLogin: true });
