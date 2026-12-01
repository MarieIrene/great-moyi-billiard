import { saveSettings } from "@/lib/db";
import { json, readBody, reply, requireAdmin } from "@/lib/api";

export async function PUT(request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  return reply(await saveSettings(body));
}
