import { createMessage } from "@/lib/db";
import { handlePublicForm } from "@/lib/api";

export const POST = (request) => handlePublicForm(request, "messages", 8, createMessage);
