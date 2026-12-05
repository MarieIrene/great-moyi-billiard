import crypto from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const ADMIN_COOKIE = "moyi_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const scrypt = promisify(crypto.scrypt);

const cleanEmail = (v) => String(v || "").trim().toLowerCase();

// Staff logins come from .env: ADMIN_EMAIL + ADMIN_PASSWORD for the first admin,
// ADMIN2_EMAIL + ADMIN2_PASSWORD for a second one.
function fromEnv() {
  return [
    [process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD],
    [process.env.ADMIN2_EMAIL, process.env.ADMIN2_PASSWORD],
  ]
    .map(([email, password], n) => ({ n, email: cleanEmail(email), password }))
    .filter((a) => a.email && a.password);
}

// An admin who changed their password in Admin → My profile uses that one instead
// of the .env password. Only its hash is stored.
async function admins() {
  const list = fromEnv();
  let saved = [];
  try {
    saved = await prisma.adminLogin.findMany();
  } catch {
    // Database not reachable: the .env passwords still work.
  }
  return list.map((a) => ({ ...a, hash: saved.find((s) => s.slot === a.n)?.passwordHash || null }));
}

export const isAdminEmail = (email) => Boolean(cleanEmail(email)) && fromEnv().some((a) => a.email === cleanEmail(email));

// The admin stays closed until at least one email and password are set in .env.
export const adminConfigured = () => fromEnv().length > 0;

async function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return `${salt}:${(await scrypt(String(password).slice(0, 200), salt, 64)).toString("hex")}`;
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

async function passwordOk(admin, password) {
  if (admin.hash) return safeEqual(await hashPassword(password || "", admin.hash.split(":")[0]), admin.hash);
  return safeEqual(password || "", admin.password);
}

// The admin's email and current password are part of the signing key, so a new
// password logs that admin out on every other device.
function sign(payload, admin) {
  const key = JSON.stringify([process.env.ADMIN_SECRET || "", admin.email, admin.hash || admin.password]);
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

// Returns the matching admin, or null.
export async function checkLogin(email, password) {
  let found = null;
  // Every admin is always checked, so the time taken never shows which part was wrong.
  for (const admin of await admins()) {
    const emailOk = safeEqual(cleanEmail(email), admin.email);
    const passOk = await passwordOk(admin, password);
    if (emailOk && passOk) found = admin;
  }
  return found;
}

export function createToken(admin) {
  const payload = `admin.${admin.n}.${Date.now() + MAX_AGE * 1000}`;
  return `${payload}.${sign(payload, admin)}`;
}

// The admin a session token belongs to, or null.
async function adminFromToken(token) {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i < 0) return null;
  const payload = token.slice(0, i);
  const [, n, exp] = payload.split(".");
  const admin = (await admins()).find((a) => String(a.n) === n);
  if (!admin || !safeEqual(token.slice(i + 1), sign(payload, admin))) return null;
  return Number.isFinite(Number(exp)) && Number(exp) > Date.now() ? admin : null;
}

export async function currentAdmin() {
  const store = await cookies();
  const admin = await adminFromToken(store.get(ADMIN_COOKIE)?.value);
  return admin && { n: admin.n, email: admin.email, changed: Boolean(admin.hash) };
}

export async function isAdmin() {
  return Boolean(await currentAdmin());
}

// Admin → My profile. Returns the updated admin (to sign a new session) or an error.
export async function changeAdminPassword(n, current, next) {
  const admin = (await admins()).find((a) => a.n === n);
  if (!admin) return { error: "Please log in again" };
  if (typeof next !== "string" || next.length < 8 || next.length > 100) return { error: "Use a password of 8 to 100 characters" };
  if (!(await passwordOk(admin, current))) return { error: "Your current password is not correct" };
  const passwordHash = await hashPassword(next);
  await prisma.adminLogin.upsert({ where: { slot: n }, create: { slot: n, passwordHash }, update: { passwordHash } });
  return { admin: { ...admin, hash: passwordHash } };
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};
