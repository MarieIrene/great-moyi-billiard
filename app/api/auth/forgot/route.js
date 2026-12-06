import { requestReset, resetChannel } from "@/lib/accounts";
import { json, rateLimited, readBody, tooMany } from "@/lib/api";

// "I forgot my password". The answer never shows whether the account exists:
// "by" only depends on what was typed (email or phone) and on what is set up.
export async function POST(request) {
  if (rateLimited(request, "forgot", 8, 30)) return tooMany();
  const body = await readBody(request);
  if (!body || typeof body.login !== "string" || !body.login.trim()) return json({ error: "Please enter your phone number or email" }, 400);
  if (rateLimited(request, `forgot:${body.login.trim().toLowerCase().slice(0, 120)}`, 3, 30)) return tooMany();
  await requestReset(body.login);
  return json({ ok: true, by: resetChannel(body.login) });
}
