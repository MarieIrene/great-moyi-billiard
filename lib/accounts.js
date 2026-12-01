// Customer accounts and sessions. Staff use the login from .env (see ./auth).
import crypto from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { cookieOptions, isAdmin, isAdminEmail } from "./auth";
import { change, check, cleanContact, edit, load } from "./db";
import { writeJson } from "./store";
import { normalizePhone } from "./format";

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

export async function getUser() {
  const [id, expires, signature] = ((await cookies()).get(USER_COOKIE)?.value || "").split(".");
  if (!id || !signature || !(Number(expires) > Date.now())) return null;
  const user = (await load("users")).find((u) => u.id === id);
  if (!user || user.blocked) return null;
  const expected = Buffer.from(sign(user, `${id}.${expires}`));
  const given = Buffer.from(signature);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? user : null;
}

// Who is using the website. Safe to send to the browser.
export async function getViewer() {
  if (await isAdmin()) return { role: "admin" };
  const user = await getUser();
  return user && { role: "customer", name: user.name, phone: user.phone, email: user.email };
}

// ---------- Accounts ----------
// For the admin: never includes the password or session key.
const safe = ({ id, name, phone, email, blocked, createdAt }) => ({ id, name, phone, email, blocked: Boolean(blocked), createdAt });
export const getAccounts = async () => (await load("users")).map(safe);

function cleanAccount(input, users, ownId) {
  const contact = cleanContact(input);
  const phone = normalizePhone(contact.phone);
  const email = contact.email.toLowerCase();
  const taken = users.some((u) => u.id !== ownId && (u.phone === phone || (email && u.email === email)));
  check(!taken && !isAdminEmail(email), "This phone number or email already has an account. Log in, or contact us for help.");
  return { name: contact.name, phone, email };
}

export async function register(input) {
  const problem = passwordProblem(input.password);
  if (problem) return { error: problem };
  const password = await hashPassword(input.password);
  return change(async () => {
    const users = await load("users");
    const item = {
      id: crypto.randomUUID(),
      ...cleanAccount(input, users),
      password,
      sessionKey: newKey(),
      blocked: false,
      createdAt: new Date().toISOString(),
    };
    users.unshift(item);
    await writeJson("users", users);
    return { item };
  });
}

// "login" is a phone number or an email address.
export async function findByLogin(login, password) {
  const text = typeof login === "string" ? login.trim().toLowerCase() : "";
  const phone = normalizePhone(text);
  const user = (await load("users")).find((u) => (text.includes("@") ? u.email === text : phone && u.phone === phone));
  // The password is always checked, so the response time never shows who has an account.
  return (await passwordMatches(password, user?.password)) && user ? user : null;
}

export const updateProfile = (id, input) =>
  edit("users", (u) => u.id === id, (user, users) => Object.assign(user, cleanAccount(input, users, id)));

const setPassword = async (id, password) => {
  const hashed = await hashPassword(password);
  return edit("users", (u) => u.id === id, (user) => Object.assign(user, { password: hashed, sessionKey: newKey() }));
};

export async function changePassword(user, current, next) {
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (!(await passwordMatches(current, user.password))) return { error: "Your current password is not correct" };
  return setPassword(user.id, next);
}

// ---------- Admin actions ----------
export async function resetPassword(id) {
  const letters = "23456789abcdefghjkmnpqrstuvwxyz";
  const password = Array.from({ length: 10 }, () => letters[crypto.randomInt(letters.length)]).join("");
  const result = await setPassword(id, password);
  return result.item ? { item: safe(result.item), password } : result;
}

export async function setBlocked(id, blocked) {
  const result = await edit("users", (u) => u.id === id, (user) => Object.assign(user, { blocked, sessionKey: newKey() }));
  return result.item ? { item: safe(result.item) } : result;
}

// Orders and bookings are kept, so the customer can add them to a new account.
export function removeAccount(id) {
  return change(async () => {
    const users = await load("users");
    if (!users.some((u) => u.id === id)) return { notFound: true };
    for (const kind of ["orders", "bookings"]) {
      const records = await load(kind);
      const owned = records.filter((r) => r.userId === id);
      owned.forEach((r) => { r.userId = ""; });
      if (owned.length) await writeJson(kind, records);
    }
    await writeJson("users", users.filter((u) => u.id !== id));
    return { ok: true };
  });
}
