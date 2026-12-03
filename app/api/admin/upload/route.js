import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { IMAGE_TYPES, detectImage } from "@/lib/images";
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
  // Stored in the database, so photos are backed up with everything else.
  await prisma.upload.create({ data: { id: name, type: IMAGE_TYPES[ext], data: buf } });
  return json({ url: `/uploads/${name}` }, 201);
}
