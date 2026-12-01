import { getAvailability } from "@/lib/db";
import { reply } from "@/lib/api";

export const dynamic = "force-dynamic";

// GET /api/availability?date=2027-01-15
export async function GET(request) {
  return reply(await getAvailability(new URL(request.url).searchParams.get("date")));
}
