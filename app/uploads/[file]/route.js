import path from "path";
import { promises as fs } from "fs";
import { UPLOAD_DIR } from "@/lib/store";
import { IMAGE_TYPES } from "@/lib/images";

// Photos uploaded in the admin. (Next.js does not serve files added to /public after a build.)
export async function GET(_request, { params }) {
  const { file } = await params;
  const match = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(file);
  if (!match) return new Response("Not found", { status: 404 });
  try {
    return new Response(await fs.readFile(path.join(UPLOAD_DIR, file)), {
      headers: {
        "Content-Type": IMAGE_TYPES[match[1]],
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
