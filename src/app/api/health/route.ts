import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** GET /api/health — checks that the Supabase auth service and database respond. Never returns keys. */
export async function GET() {
  const checks: Record<string, "ok" | string> = {};

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.getSession();
    checks.auth = error ? error.message : "ok";
  } catch (e) {
    checks.auth = e instanceof Error ? e.message : "error";
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    checks.database = error ? error.message : "ok";
  } catch (e) {
    checks.database = e instanceof Error ? e.message : "error";
  }

  const healthy = Object.values(checks).every((v) => v === "ok");
  return NextResponse.json(
    { status: healthy ? "ok" : "degraded", checks },
    { status: healthy ? 200 : 503 },
  );
}
