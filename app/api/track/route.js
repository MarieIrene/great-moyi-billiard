import { trackRecord, customerAction } from "@/lib/db";
import { getUser } from "@/lib/accounts";
import { json, readBody, rateLimited, reply, tooMany } from "@/lib/api";

// POST (not GET) so phone numbers never end up in URLs or server logs.
// Without "action" it looks up a record; with "action" it cancels it or sends payment details.
export async function POST(request) {
  if (rateLimited(request, "track", 40)) return tooMany();
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  const userId = (await getUser())?.id;
  const result = body.action ? await customerAction(body, userId) : await trackRecord(body.ref, body.phone, userId);
  if (result.notFound) return json({ error: "No order or booking matches this reference and phone number. Please check both." }, 404);
  return reply(result);
}
