import { ADMIN_COOKIE, cookieOptions } from "@/lib/auth";
import { USER_COOKIE } from "@/lib/accounts";
import { json } from "@/lib/api";

export async function POST() {
  const res = json({ ok: true });
  for (const name of [ADMIN_COOKIE, USER_COOKIE]) res.cookies.set(name, "", { ...cookieOptions, maxAge: 0 });
  return res;
}
