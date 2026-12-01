import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getProgramCards } from "@/lib/programs/queries";

/**
 * GET /api/programs?lang=ka
 * Program cards: id, slug and short info only. Each item links to /api/programs/[slug].
 */
export async function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang") ?? defaultLocale;
  if (!hasLocale(lang)) {
    return NextResponse.json({ error: "Unsupported language. Use ka, en or ru." }, { status: 400 });
  }

  const cards = await getProgramCards(lang);
  return NextResponse.json({
    lang,
    count: cards.length,
    programs: cards.map((c) => ({
      id: c.id,
      slug: c.slug,
      code: c.code,
      icon: c.icon,
      title: c.title,
      lead: c.lead,
      short_info: c.shortInfo,
      url: `/${lang}/programs/${c.slug}`,
      api: `/api/programs/${c.slug}?lang=${lang}`,
    })),
  });
}
