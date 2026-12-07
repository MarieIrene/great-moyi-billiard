import { changePassword, createSession, getUser, updateProfile, userCookieOptions, USER_COOKIE } from "@/lib/accounts";
import { claimRecord, markSeen } from "@/lib/db";
import { json, rateLimited, readBody, reply, tooMany } from "@/lib/api";

// Everything a customer can change in their own account.
export async function POST(request) {
  const user = await getUser();
  if (!user) return json({ error: "Please log in again" }, 401);
  if (rateLimited(request, `account:${user.id}`, 30)) return tooMany();
  const body = await readBody(request);

  if (body?.action === "profile") {
    const result = await updateProfile(user.id, body);
    return result.item ? json({ ok: true }) : reply(result);
  }
  if (body?.action === "password") {
    if (body.confirm !== undefined && body.confirm !== body.next) return json({ error: "The two passwords are not the same" }, 400);
    const result = await changePassword(user, body.current, body.next);
    if (!result.item) return reply(result);
    // Other devices are logged out; this one stays logged in.
    const res = json({ ok: true });
    res.cookies.set(USER_COOKIE, createSession(result.item), userCookieOptions);
    return res;
  }
  if (body?.action === "seen") {
    await markSeen(user.id, body.section);
    return json({ ok: true });
  }
  if (body?.action === "claim") {
    const result = await claimRecord(user.id, body.ref, body.phone);
    if (result.notFound) return json({ error: "No order or booking matches this reference and phone number. Please check both." }, 404);
    return result.item ? json({ ok: true }) : reply(result);
  }
  return json({ error: "Invalid request" }, 400);
}
