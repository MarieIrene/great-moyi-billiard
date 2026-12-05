import { ADMIN_COOKIE, changeAdminPassword, cookieOptions, createToken, currentAdmin } from "@/lib/auth";
import { json, rateLimited, readBody, tooMany } from "@/lib/api";

// Admin → My profile: an admin changes their own password.
export async function POST(request) {
  const admin = await currentAdmin();
  if (!admin) return json({ error: "Please log in again" }, 401);
  if (rateLimited(request, `admin-password:${admin.n}`, 10, 15)) return tooMany();
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  if (body.next !== body.confirm) return json({ error: "The two passwords are not the same" }, 400);
  const result = await changeAdminPassword(admin.n, body.current, body.next);
  if (result.error) return json({ error: result.error }, 400);
  // Other devices are logged out; this one gets a new session and stays logged in.
  const res = json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createToken(result.admin), cookieOptions);
  return res;
}
