import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth/profile";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/admin/id-card/[userId] — admins only.
 * Redirects to a 60-second signed URL of the military ID card photo in the private bucket.
 */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/admin/id-card/[userId]">,
) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin" || profile.status !== "approved") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { userId } = await params;
  // Read the path through the admin's own session (RLS: admins only).
  const supabase = await createClient();
  const { data } = await supabase
    .from("military_profiles")
    .select("id_card_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data?.id_card_path) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const { data: signed, error } = await createAdminClient()
    .storage.from("military-ids")
    .createSignedUrl(data.id_card_path, 60);
  if (error || !signed) return NextResponse.json({ error: "Not available." }, { status: 404 });

  // PII-003: every view of an ID photo is recorded. No log entry, no photo.
  const { error: logError } = await supabase.from("audit_log").insert({
    actor_id: profile.id,
    target_user_id: userId,
    action: "view_id_card",
    details: {},
  });
  if (logError) {
    console.error(`[admin] id-card view not logged: ${logError.message}`);
    return NextResponse.json({ error: "Not available." }, { status: 503 });
  }

  const response = NextResponse.redirect(signed.signedUrl);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
