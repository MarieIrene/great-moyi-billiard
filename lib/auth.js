import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "moyi_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const cleanEmail = (v) => String(v || "").trim().toLowerCase();

export const isAdminEmail = (email) => Boolean(cleanEmail(email)) && cleanEmail(email) === cleanEmail(process.env.ADMIN_EMAIL);

// The admin stays closed until both values are set in .env.
export const adminConfigured = () => Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

// The login details are part of the signing key, so changing the email or
// password logs out every device.
function sign(payload) {
  const key = JSON.stringify([process.env.ADMIN_SECRET || "", cleanEmail(process.env.ADMIN_EMAIL), process.env.ADMIN_PASSWORD]);
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkLogin(email, password) {
  if (!adminConfigured()) return false;
  // Both are always checked, so the response never shows which one was wrong.
  const emailOk = safeEqual(cleanEmail(email), cleanEmail(process.env.ADMIN_EMAIL));
  const passwordOk = safeEqual(password || "", process.env.ADMIN_PASSWORD);
  return emailOk && passwordOk;
}

export function createToken() {
  const payload = `admin.${Date.now() + MAX_AGE * 1000}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token) {
  if (!token || !adminConfigured()) return false;
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i);
  if (!safeEqual(token.slice(i + 1), sign(payload))) return false;
  const exp = Number(payload.split(".")[1]);
  return Number.isFinite(exp) && exp > Date.now();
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
