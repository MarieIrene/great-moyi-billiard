import { ADMIN_COOKIE, cookieOptions } from "@/lib/auth";
import { createSession, register, userCookieOptions, USER_COOKIE } from "@/lib/accounts";
import { json, rateLimited, readBody, reply, tooMany } from "@/lib/api";

export async function POST(request) {
  if (rateLimited(request, "register", 15)) return tooMany();
  const body = await readBody(request);
  if (!body || body.website) return json({ error: "Invalid request" }, 400);
  const result = await register(body);
  if (result.error) return reply(result);
  const res = json({ ok: true, role: "customer" }, 201);
  res.cookies.set(ADMIN_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  res.cookies.set(USER_COOKIE, createSession(result.item), userCookieOptions);
  return res;
}
