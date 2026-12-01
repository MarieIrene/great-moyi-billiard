import { NextResponse } from "next/server";
import { getUser } from "./accounts";
import { isAdmin } from "./auth";
import { getSettings } from "./db";

export const json = (data, status = 200) => NextResponse.json(data, { status });

export async function readBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  return (await isAdmin()) ? null : json({ error: "Please log in again" }, 401);
}

// Turns a result from lib/db into a response.
export function reply(result, status = 200) {
  if (result.notFound) return json({ error: "Not found" }, 404);
  if (result.error) return json({ error: result.error }, 400);
  return json(result, status);
}

// In-memory rate limit per visitor. The last forwarded address is the one
// added by our own proxy, so a visitor cannot fake it behind a proxy.
const buckets = (globalThis.__moyiHits ??= new Map());

export function rateLimited(request, name, max, minutes = 10) {
  const ip = (request.headers.get("x-forwarded-for") || "local").split(",").pop().trim();
  const key = `${name}:${ip}`;
  const time = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.until < time) buckets.delete(k);
  const bucket = buckets.get(key);
  if (!bucket || bucket.until < time) {
    buckets.set(key, { count: 1, until: time + minutes * 60000 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > max;
}

export const tooMany = () => json({ error: "Too many attempts. Please wait a few minutes or contact us directly." }, 429);

// Shared handling for public forms: rate limit, spam trap, login check, then save.
// Staff can order and book for customers who call, so they pass the login check too.
export async function handlePublicForm(request, name, max, save, { needsLogin = false } = {}) {
  if (rateLimited(request, name, max)) return tooMany();
  const body = await readBody(request);
  if (!body || body.website) return json({ error: "Invalid request" }, 400); // "website" is hidden; only bots fill it in
  const user = await getUser();
  if (needsLogin && !user && (await getSettings()).requireLogin && !(await isAdmin())) {
    return json({ error: "Please log in to continue" }, 401);
  }
  const result = await save(body, user);
  if (result.error) return reply(result);
  return json({ ok: true, ref: result.item.ref }, 201);
}
