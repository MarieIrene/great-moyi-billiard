import { ADMIN_COOKIE, cookieOptions } from "@/lib/auth";
import { createSession, resetWithCode, userCookieOptions, USER_COOKIE } from "@/lib/accounts";
import { json, rateLimited, readBody, reply, tooMany } from "@/lib/api";

// Chooses a new password with the code sent by SMS, then logs the customer in.
export async function POST(request) {
  if (rateLimited(request, "reset-code", 10, 30)) return tooMany();
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  const result = await resetWithCode(body.login, body.code, body.password);
  if (!result.item) return reply(result);
  const res = json({ ok: true, role: "customer" });
  res.cookies.set(ADMIN_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  res.cookies.set(USER_COOKIE, createSession(result.item), userCookieOptions);
  return res;
}
