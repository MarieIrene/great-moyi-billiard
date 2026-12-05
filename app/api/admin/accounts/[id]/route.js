import { createResetLink, removeAccount, setBlocked } from "@/lib/accounts";
import { json, readBody, reply, requireAdmin } from "@/lib/api";

export async function PATCH(request, { params }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const body = await readBody(request);
  if (body?.action === "resetLink") return reply(await createResetLink(id));
  if (typeof body?.blocked === "boolean") return reply(await setBlocked(id, body.blocked));
  return json({ error: "Invalid request" }, 400);
}

export async function DELETE(_request, { params }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  return reply(await removeAccount((await params).id));
}
