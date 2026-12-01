import { adminResources } from "@/lib/db";
import { json, readBody, reply, requireAdmin } from "@/lib/api";

export async function POST(request, { params }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { resource } = await params;
  const create = Object.hasOwn(adminResources, resource) && adminResources[resource].create;
  if (!create) return json({ error: "Not found" }, 404);
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  return reply(await create(body), 201);
}
