import { NextResponse, type NextRequest } from "next/server";
import { purgeIdCards } from "@/lib/admin/id-card-retention";

/**
 * Daily Vercel Cron (vercel.json): deletes military ID photos 7 days after the decision
 * (audit PII-001). Vercel sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set;
 * without it the route refuses to run. The admin panel also runs the purge on each visit.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    return NextResponse.json(await purgeIdCards());
  } catch (e) {
    console.error(`[cron] id-card purge failed: ${(e as Error).message}`);
    return NextResponse.json({ error: "Failed." }, { status: 500 });
  }
}
