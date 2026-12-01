import { adminResources } from "@/lib/db";
import { json, readBody, reply, requireAdmin } from "@/lib/api";

async function find(params) {
  const { resource, id } = await params;
  return { id, actions: Object.hasOwn(adminResources, resource) ? adminResources[resource] : null };
}

export async function PATCH(request, { params }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id, actions } = await find(params);
  if (!actions) return json({ error: "Not found" }, 404);
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  return reply(await actions.update(id, body));
}

export async function DELETE(_request, { params }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id, actions } = await find(params);
  if (!actions) return json({ error: "Not found" }, 404);
  return reply(await actions.remove(id));
}
