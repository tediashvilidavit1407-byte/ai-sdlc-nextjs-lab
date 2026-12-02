import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getSessionUser } from "@/lib/auth/session";
import { getProgramDetail } from "@/lib/programs/queries";

/**
 * GET /api/programs/[slug]?lang=ka — members only.
 * Requires a signed-in session (cookie); the database also refuses private rows to guests.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/programs/[slug]">) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "WWW-Authenticate": "Bearer", "Cache-Control": "no-store" } },
    );
  }

  const { slug } = await params;
  const lang = request.nextUrl.searchParams.get("lang") ?? defaultLocale;
  if (!hasLocale(lang)) {
    return NextResponse.json({ error: "Unsupported language. Use ka, en or ru." }, { status: 400 });
  }

  const program = await getProgramDetail(lang, slug);
  if (!program) {
    return NextResponse.json({ error: `Program "${slug}" not found.` }, { status: 404 });
  }

  return NextResponse.json(
    {
      lang,
      program: {
        id: program.id,
        slug: program.slug,
        code: program.code,
        title: program.title,
        lead: program.lead,
        short_info: program.shortInfo,
        long_info: program.longInfo,
        outcomes: program.outcomes,
        audience: program.audience,
        modules: program.modules.map((m) => ({
          slug: m.slug,
          title: m.title,
          short_info: m.shortInfo,
        })),
        format: program.format,
        url: `/${lang}/programs/${program.slug}`,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
