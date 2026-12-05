import { adminConfigured, checkLogin, createToken, cookieOptions, ADMIN_COOKIE } from "@/lib/auth";
import { createSession, findByLogin, userCookieOptions, USER_COOKIE } from "@/lib/accounts";
import { json, rateLimited, readBody, tooMany } from "@/lib/api";

// One login for everyone: staff (email from .env) and customers (phone or email).
export async function POST(request) {
  if (rateLimited(request, "login", 60, 15)) return tooMany();
  const body = await readBody(request);
  if (!body) return json({ error: "Invalid request" }, 400);
  if (body.staff && !adminConfigured()) {
    return json({ error: "Admin is not set up. Add ADMIN_EMAIL and ADMIN_PASSWORD to .env" }, 503);
  }
  // Many phones can share one mobile network address, so each login also has its own smaller limit.
  const name = String(body.login || "").trim().toLowerCase().slice(0, 120);
  if (rateLimited(request, `login:${name}`, 10, 15)) return tooMany();

  const admin = await checkLogin(body.login, body.password);
  const user = await findByLogin(body.login, body.password);
  if (!admin && !user) {
    await new Promise((r) => setTimeout(r, 600));
    return json({ error: "Those login details are not correct. Please try again." }, 401);
  }
  if (!admin && user.blocked) return json({ error: "This account is blocked. Please contact us." }, 403);

  const res = json({ ok: true, role: admin ? "admin" : "customer" });
  res.cookies.set(ADMIN_COOKIE, admin ? createToken(admin) : "", admin ? cookieOptions : { ...cookieOptions, maxAge: 0 });
  res.cookies.set(USER_COOKIE, admin ? "" : createSession(user), admin ? { ...userCookieOptions, maxAge: 0 } : userCookieOptions);
  return res;
}
