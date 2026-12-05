import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "moyi_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const cleanEmail = (v) => String(v || "").trim().toLowerCase();

// Staff logins come from .env: ADMIN_EMAIL + ADMIN_PASSWORD for the first admin,
// ADMIN2_EMAIL + ADMIN2_PASSWORD for a second one. Each admin has their own password.
function admins() {
  return [
    [process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD],
    [process.env.ADMIN2_EMAIL, process.env.ADMIN2_PASSWORD],
  ]
    .map(([email, password], n) => ({ n, email: cleanEmail(email), password }))
    .filter((a) => a.email && a.password);
}

export const isAdminEmail = (email) => Boolean(cleanEmail(email)) && admins().some((a) => a.email === cleanEmail(email));

// The admin stays closed until at least one email and password are set in .env.
export const adminConfigured = () => admins().length > 0;

// An admin's own email and password are part of the signing key, so changing
// them logs that admin out on every device.
function sign(payload, admin) {
  const key = JSON.stringify([process.env.ADMIN_SECRET || "", admin.email, admin.password]);
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Returns the matching admin, or null.
export function checkLogin(email, password) {
  let found = null;
  // Every admin is always checked, so the time taken never shows which part was wrong.
  for (const admin of admins()) {
    const emailOk = safeEqual(cleanEmail(email), admin.email);
    const passwordOk = safeEqual(password || "", admin.password);
    if (emailOk && passwordOk) found = admin;
  }
  return found;
}

export function createToken(admin) {
  const payload = `admin.${admin.n}.${Date.now() + MAX_AGE * 1000}`;
  return `${payload}.${sign(payload, admin)}`;
}

export function verifyToken(token) {
  if (!token) return false;
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i);
  const [, n, exp] = payload.split(".");
  const admin = admins().find((a) => String(a.n) === n);
  if (!admin || !safeEqual(token.slice(i + 1), sign(payload, admin))) return false;
  return Number.isFinite(Number(exp)) && Number(exp) > Date.now();
}

export async function isAdmin() {
  const store = await cookies();
  return verifyToken(store.get(ADMIN_COOKIE)?.value);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};
