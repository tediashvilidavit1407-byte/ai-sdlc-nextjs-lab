import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getProgramBySlug } from "@/lib/programs/queries";

/**
 * GET /api/programs/[slug]?lang=ka
 * One program by its unique slug, including the long info.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/programs/[slug]">) {
  const { slug } = await params;
  const lang = request.nextUrl.searchParams.get("lang") ?? defaultLocale;
  if (!hasLocale(lang)) {
    return NextResponse.json({ error: "Unsupported language. Use ka, en or ru." }, { status: 400 });
  }

  const program = await getProgramBySlug(lang, slug);
  if (!program) {
    return NextResponse.json({ error: `Program "${slug}" not found.` }, { status: 404 });
  }

  return NextResponse.json({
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
      modules: program.modules,
      format: program.format,
      audience: program.audience,
      url: `/${lang}/programs/${program.slug}`,
    },
  });
}
