import crypto from "crypto";
import path from "path";
import { promises as fs } from "fs";
import { UPLOAD_DIR } from "@/lib/store";
import { detectImage } from "@/lib/images";
import { json, requireAdmin } from "@/lib/api";

const MAX_BYTES = 6 * 1024 * 1024;

export async function POST(request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const tooBig = () => json({ error: "The photo must be smaller than 6 MB" }, 413);
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 10000) return tooBig();
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") return json({ error: "Choose a photo" }, 400);
  if (file.size > MAX_BYTES) return tooBig();
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = detectImage(buf);
  if (!ext) return json({ error: "Use a JPG, PNG or WebP photo" }, 400);
  const name = `${crypto.randomUUID()}.${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), buf);
  return json({ url: `/uploads/${name}` }, 201);
}
