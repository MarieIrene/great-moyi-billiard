// Customer accounts and sessions. Staff use the login from .env (see ./auth).
import crypto from "crypto";
import { cache } from "react";
import { promisify } from "util";
import { cookies } from "next/headers";
import { cookieOptions, isAdmin, isAdminEmail } from "./auth";
import { all, change, check, cleanContact, edit, one } from "./db";
import { normalizePhone } from "./format";
import { mailConfigured, sendMail } from "./mail";
import { sendSms, smsConfigured } from "./notify";
import { site } from "./site";

export const USER_COOKIE = "moyi_user";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
export const userCookieOptions = { ...cookieOptions, maxAge: MAX_AGE };

// ---------- Passwords ----------
const scrypt = promisify(crypto.scrypt);
const newKey = () => crypto.randomBytes(32).toString("hex");
const NO_USER = `${"0".repeat(32)}:${"0".repeat(128)}`;

async function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}

async function passwordMatches(password, stored = NO_USER) {
  const typed = typeof password === "string" ? password.slice(0, 200) : "";
  const hashed = await hashPassword(typed, stored.split(":")[0]);
  return crypto.timingSafeEqual(Buffer.from(hashed), Buffer.from(stored));
}

const passwordProblem = (password) =>
  typeof password !== "string" || password.length < 8 || password.length > 100 ? "Use a password of 8 to 100 characters" : "";

// ---------- Sessions ----------
// Each account has its own signing key. A new key logs out every device.
const sign = (user, payload) => crypto.createHmac("sha256", user.sessionKey).update(payload).digest("hex");

export function createSession(user) {
  const payload = `${user.id}.${Date.now() + MAX_AGE * 1000}`;
  return `${payload}.${sign(user, payload)}`;
}

// Shared by the layout and the page while one page is drawn.
export const getUser = cache(async () => {
  const [id, expires, signature] = ((await cookies()).get(USER_COOKIE)?.value || "").split(".");
  if (!id || !signature || !(Number(expires) > Date.now())) return null;
  const user = await one("users", { id });
  if (!user || user.blocked) return null;
  const expected = Buffer.from(sign(user, `${id}.${expires}`));
  const given = Buffer.from(signature);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? user : null;
});

// Who is using the website. Safe to send to the browser.
export async function getViewer() {
  if (await isAdmin()) return { role: "admin" };
  const user = await getUser();
  return user && { role: "customer", name: user.name, firstName: user.firstName, lastName: user.lastName, phone: user.phone, email: user.email };
}

// ---------- Accounts ----------
// For the admin: never includes the password or session key.
const safe = ({ id, name, firstName, lastName, phone, email, blocked, resetAskedAt, createdAt }) =>
  ({ id, name, firstName, lastName, phone, email, blocked: Boolean(blocked), resetAskedAt, createdAt });
export const getAccounts = async () => (await all("users")).map(safe);

async function cleanAccount(tx, input, ownId) {
  const contact = cleanContact(input);
  const phone = normalizePhone(contact.phone);
  const email = contact.email.toLowerCase();
  const taken = await tx.user.findFirst({
    where: { ...(ownId ? { id: { not: ownId } } : {}), OR: [{ phone }, ...(email ? [{ email }] : [])] },
    select: { id: true },
  });
  check(!taken && !isAdminEmail(email), "This phone number or email already has an account. Log in, or contact us for help.");
  return { name: contact.name, firstName: contact.firstName, lastName: contact.lastName, phone, email };
}

export async function register(input) {
  const problem = passwordProblem(input.password);
  if (problem) return { error: problem };
  const password = await hashPassword(input.password);
  return change(async (tx) => {
    const account = await cleanAccount(tx, input);
    const row = await tx.user.create({ data: { ...account, email: account.email || null, password, sessionKey: newKey() } });
    return { item: await one("users", { id: row.id }, tx) };
  });
}

// "login" is a phone number or an email address.
export async function findByLogin(login, password) {
  const text = typeof login === "string" ? login.trim().toLowerCase() : "";
  const phone = normalizePhone(text);
  const where = text.includes("@") ? { email: text.slice(0, 120) } : phone ? { phone } : null;
  const user = where && (await one("users", where));
  // The password is always checked, so the response time never shows who has an account.
  return (await passwordMatches(password, user?.password)) && user ? user : null;
}

export const updateProfile = (id, input) =>
  edit("users", { id }, async (user, tx) => Object.assign(user, await cleanAccount(tx, input, id)));

const setPassword = async (id, password) => {
  const hashed = await hashPassword(password);
  return edit("users", { id: String(id) }, (user) => Object.assign(user, { password: hashed, sessionKey: newKey() }));
};

export async function changePassword(user, current, next) {
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (!(await passwordMatches(current, user.password))) return { error: "Your current password is not correct" };
  return setPassword(user.id, next);
}

// ---------- Forgotten passwords ----------
// A one-time link lets the customer choose a new password. Only its hash is
// stored, so even someone reading the database cannot use a link.
const RESET_HOURS = 24;
const hashToken = (token) => crypto.createHash("sha256").update(String(token)).digest("hex");

async function newResetLink(userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  await change((tx) => tx.passwordReset.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_HOURS * 3600e3) },
  }));
  return `${site.url}/reset-password?token=${token}`;
}

// How the customer gets help for what they typed: an email link, a code by SMS,
// or (when neither is set up) a link our team sends on WhatsApp. It depends only
// on what was typed, never on whether the account exists.
export const resetChannel = (login) => {
  const text = String(login || "").trim();
  if (text.includes("@")) return mailConfigured() ? "email" : "team";
  return smsConfigured() ? "phone" : "team";
};

// The answer is the same whether or not the account exists, so nobody can use
// this form to find out who has an account.
export async function requestReset(login) {
  const text = typeof login === "string" ? login.trim().toLowerCase().slice(0, 120) : "";
  const phone = normalizePhone(text);
  const byEmail = text.includes("@");
  const where = byEmail ? { email: text } : phone ? { phone } : null;
  const user = where && (await one("users", where));
  if (!user || user.blocked) return { ok: true };
  await edit("users", { id: user.id }, (u) => Object.assign(u, { resetAskedAt: new Date() }));
  if (byEmail && user.email && mailConfigured()) {
    const link = await newResetLink(user.id);
    await sendMail({
      to: user.email,
      subject: "Choose a new password for Great Moyi Billiards",
      text: `Hello ${user.firstName || user.name},

Open this link to choose a new password. It works once, for ${RESET_HOURS} hours:
${link}

If you did not ask for this, you can ignore this email.

Great Moyi Billiards`,
    }).catch((err) => console.error("Reset email not sent:", err.message));
  }
  if (!byEmail && smsConfigured()) {
    const code = await newResetCode(user.id);
    await sendSms(user.phone, `Great Moyi Billiards: your code to choose a new password is ${code}. It works for ${CODE_MINUTES} minutes. Do not share it with anyone.`)
      .catch((err) => console.error("Reset SMS not sent:", err.message));
  }
  return { ok: true };
}

// ---------- Codes by SMS ----------
// A 6-digit code for 15 minutes. Only a hash is kept, each new code replaces the
// old ones, and after 5 wrong tries the code stops working.
const CODE_MINUTES = 15;
const CODE_TRIES = 5;

async function newResetCode(userId) {
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, "0");
  const resetId = crypto.randomUUID();
  await change(async (tx) => {
    await tx.passwordReset.updateMany({ where: { userId, kind: "code", usedAt: null }, data: { usedAt: new Date() } });
    await tx.passwordReset.create({
      data: { id: resetId, userId, kind: "code", tokenHash: hashToken(`${resetId}:${code}`), expiresAt: new Date(Date.now() + CODE_MINUTES * 60e3) },
    });
  });
  return code;
}

const WRONG_CODE = "This code is not correct or has expired. Ask for a new code.";

export async function resetWithCode(login, code, password) {
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const phone = normalizePhone(login);
  const digits = String(code || "").replace(/\D/g, "");
  if (!phone || digits.length !== 6) return { error: WRONG_CODE };
  const user = await one("users", { phone });
  if (!user) return { error: WRONG_CODE };
  const hashed = await hashPassword(password);
  return change(async (tx) => {
    const reset = await tx.passwordReset.findFirst({
      where: { userId: user.id, kind: "code", usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    check(reset, WRONG_CODE);
    if (reset.tokenHash !== hashToken(`${reset.id}:${digits}`)) {
      const tries = reset.attempts + 1;
      await tx.passwordReset.update({ where: { id: reset.id }, data: { attempts: tries, ...(tries >= CODE_TRIES ? { usedAt: new Date() } : {}) } });
      return { error: tries >= CODE_TRIES ? "Too many wrong codes. Ask for a new code." : WRONG_CODE };
    }
    await tx.passwordReset.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
    const saved = await tx.user.update({ where: { id: user.id }, data: { password: hashed, sessionKey: newKey(), resetAskedAt: null } });
    check(!saved.blocked, "This account is blocked. Please contact us.");
    return { item: await one("users", { id: user.id }, tx) };
  });
}

export async function resetWithToken(token, password) {
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const hashed = await hashPassword(password);
  return change(async (tx) => {
    const reset = typeof token === "string" && token ? await tx.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } }) : null;
    check(reset && !reset.usedAt && reset.expiresAt > new Date(), "This link has expired or was already used. Please ask for a new one.");
    // Every link for this account stops working, and every device is logged out.
    await tx.passwordReset.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: new Date() } });
    const user = await tx.user.update({ where: { id: reset.userId }, data: { password: hashed, sessionKey: newKey(), resetAskedAt: null } });
    check(!user.blocked, "This account is blocked. Please contact us.");
    return { item: await one("users", { id: user.id }, tx) };
  });
}

// ---------- Admin actions ----------
// Staff send this link to the customer, for example on WhatsApp. Staff never see the password.
export async function createResetLink(id) {
  const user = await one("users", { id: String(id) });
  if (!user) return { notFound: true };
  return { item: safe(user), link: await newResetLink(user.id), hours: RESET_HOURS };
}

export async function setBlocked(id, blocked) {
  const result = await edit("users", { id: String(id) }, (user) => Object.assign(user, { blocked, sessionKey: newKey() }));
  return result.item ? { item: safe(result.item) } : result;
}

// Orders and bookings are kept (the database unlinks them), so the customer can add them to a new account.
export function removeAccount(id) {
  return change(async (tx) => {
    if (!(await one("users", { id: String(id) }, tx))) return { notFound: true };
    await tx.user.delete({ where: { id: String(id) } });
    return { ok: true };
  });
}
