import { prisma } from "@/lib/prisma";

// Photos uploaded in the admin, read from the database.
export async function GET(_request, { params }) {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(file)) return new Response("Not found", { status: 404 });
  const photo = await prisma.upload.findUnique({ where: { id: file } });
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.data, {
    headers: { "Content-Type": photo.type, "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" },
  });
}
