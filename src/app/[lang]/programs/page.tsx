import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProgramCard } from "@/components/programs/program-card";
import { SectionHeading } from "@/components/landing/section-heading";
import { TopoBackground } from "@/components/landing/topo-background";
import { hasLocale, locales } from "@/i18n/config";
import { getPrograms } from "@/lib/programs/queries";
import { getDictionary } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/programs">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    title: `${t.programPage.allTitle} | ${t.brand.name}`,
    description: t.programPage.allSubtitle,
    alternates: {
      canonical: `/${lang}/programs`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}/programs`])),
    },
  };
}

export default async function ProgramsPage({ params }: PageProps<"/[lang]/programs">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, programs] = await Promise.all([getDictionary(lang), getPrograms(lang)]);

  return (
    <main id="main" className="flex-1">
      <section className="relative isolate overflow-hidden border-b border-border">
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-20" />
        <TopoBackground className="absolute inset-0 -z-10 h-full w-full text-olive" />
        <div className="mx-auto max-w-6xl px-5 pt-20 pb-16">
          <SectionHeading
            eyebrow={t.programs.eyebrow}
            title={t.programPage.allTitle}
            subtitle={t.programPage.allSubtitle}
          />
        </div>
      </section>
      <section className="py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 lg:grid-cols-3">
          {programs.map((program) => (
            <ProgramCard
              key={program.slug}
              lang={lang}
              program={program}
              cta={t.programPage.viewProgram}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
