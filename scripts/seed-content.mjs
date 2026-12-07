// Upserts site content from supabase/seed/*.json into Supabase.
// Usage: node --env-file=.env.local scripts/seed-content.mjs [programs|principles|pages|relations|trainers|site_settings]
// Uses the service role key (server-side only); never print it.
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const db = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function load(name) {
  return JSON.parse(
    await readFile(new URL(`../supabase/seed/${name}.json`, import.meta.url), "utf8"),
  );
}

/** Upsert one parent row, returning its id. */
async function upsertRow(table, row, onConflict) {
  const { data, error } = await db.from(table).upsert(row, { onConflict }).select("id").single();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data.id;
}

/** Upsert the per-language rows of a parent. */
async function upsertTranslations(table, fk, id, translations) {
  const rows = Object.entries(translations).map(([locale, t]) => ({ [fk]: id, locale, ...t }));
  const { error } = await db.from(table).upsert(rows, { onConflict: `${fk},locale` });
  if (error) throw new Error(`${table}: ${error.message}`);
}

/** Child collection of a program (modules, outcomes, audiences). */
async function upsertChildren(programId, items, cfg) {
  // `principles` are relation links, written by the "relations" seeder.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  for (const { translations, principles: _links, ...child } of items) {
    const id = await upsertRow(cfg.table, { ...child, program_id: programId }, cfg.conflict);
    await upsertTranslations(cfg.translations, cfg.fk, id, translations);
  }
}

const seeders = {
  async programs() {
    for (const {
      translations,
      modules = [],
      outcomes = [],
      audiences = [],
      ...program
    } of await load("programs")) {
      const id = await upsertRow("programs", program, "slug");
      // Public texts → program_translations; private texts → program_private_translations (spec 007).
      const pub = {};
      const priv = {};
      for (const [locale, { long_info, delivery_info, ...rest }] of Object.entries(translations)) {
        pub[locale] = rest;
        priv[locale] = { long_info, delivery_info };
      }
      await upsertTranslations("program_translations", "program_id", id, pub);
      await upsertTranslations("program_private_translations", "program_id", id, priv);
      await upsertChildren(id, modules, {
        table: "program_modules",
        conflict: "program_id,slug",
        translations: "program_module_translations",
        fk: "module_id",
      });
      await upsertChildren(id, outcomes, {
        table: "program_outcomes",
        conflict: "program_id,sort_order",
        translations: "program_outcome_translations",
        fk: "outcome_id",
      });
      await upsertChildren(id, audiences, {
        table: "program_audiences",
        conflict: "program_id,sort_order",
        translations: "program_audience_translations",
        fk: "audience_id",
      });
      console.log(
        `✓ programs/${program.slug} (${modules.length} modules, ${outcomes.length} outcomes, ${audiences.length} audiences)`,
      );
    }
  },

  async principles() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const { translations, programs: _links, ...principle } of await load("principles")) {
      const id = await upsertRow("principles", principle, "slug");
      await upsertTranslations("principle_translations", "principle_id", id, translations);
      console.log(`✓ principles/${principle.slug}`);
    }
  },

  async pages() {
    for (const { translations, items = [], ...page } of await load("pages")) {
      const id = await upsertRow("pages", page, "slug");
      await upsertTranslations("page_translations", "page_id", id, translations);
      for (const { translations: itemTranslations, ...item } of items) {
        const itemId = await upsertRow("page_items", { ...item, page_id: id }, "page_id,key");
        await upsertTranslations("page_item_translations", "item_id", itemId, itemTranslations);
      }
      console.log(`✓ pages/${page.slug} (${items.length} items)`);
    }
  },

  /** Relation tables (run after programs and principles exist). */
  async relations() {
    const id = async (table, slug) => {
      const { data, error } = await db.from(table).select("id").eq("slug", slug).single();
      if (error) throw new Error(`${table}/${slug}: ${error.message}`);
      return data.id;
    };
    let count = 0;
    for (const program of await load("programs")) {
      const programId = await id("programs", program.slug);
      for (const m of program.modules) {
        for (const principleSlug of m.principles ?? []) {
          const { data: mod } = await db
            .from("program_modules")
            .select("id")
            .eq("program_id", programId)
            .eq("slug", m.slug)
            .single();
          const { error } = await db
            .from("module_principles")
            .upsert({ module_id: mod.id, principle_id: await id("principles", principleSlug) });
          if (error) throw new Error(`module_principles: ${error.message}`);
          count++;
        }
      }
    }
    for (const principle of await load("principles")) {
      for (const programSlug of principle.programs ?? []) {
        const { error } = await db.from("principle_programs").upsert({
          principle_id: await id("principles", principle.slug),
          program_id: await id("programs", programSlug),
        });
        if (error) throw new Error(`principle_programs: ${error.message}`);
        count++;
      }
    }
    console.log(`✓ relations (${count} links)`);
  },

  /** Trainers and their program links (run after programs exist). */
  async trainers() {
    for (const { translations, programs = [], ...trainer } of await load("trainers")) {
      const id = await upsertRow("trainers", trainer, "slug");
      await upsertTranslations("trainer_translations", "trainer_id", id, translations);
      for (const programSlug of programs) {
        const { data, error } = await db
          .from("programs")
          .select("id")
          .eq("slug", programSlug)
          .single();
        if (error) throw new Error(`programs/${programSlug}: ${error.message}`);
        const { error: linkError } = await db
          .from("program_trainers")
          .upsert({ program_id: data.id, trainer_id: id });
        if (linkError) throw new Error(`program_trainers: ${linkError.message}`);
      }
      console.log(
        `✓ trainers/${trainer.slug} (${programs.length} programs, published=${trainer.published})`,
      );
    }
  },

  async site_settings() {
    const { translations, ...settings } = await load("site_settings");
    const { error } = await db
      .from("site_settings")
      .upsert({ id: true, ...settings }, { onConflict: "id" });
    if (error) throw new Error(`site_settings: ${error.message}`);
    const rows = Object.entries(translations).map(([locale, t]) => ({ locale, ...t }));
    const { error: tError } = await db
      .from("site_settings_translations")
      .upsert(rows, { onConflict: "locale" });
    if (tError) throw new Error(`site_settings_translations: ${tError.message}`);
    console.log(`✓ site_settings (${rows.length} locales)`);
  },
};

const requested = process.argv[2] ? [process.argv[2]] : Object.keys(seeders);
for (const name of requested) {
  if (!seeders[name]) throw new Error(`Unknown collection "${name}"`);
  await seeders[name]();
}
