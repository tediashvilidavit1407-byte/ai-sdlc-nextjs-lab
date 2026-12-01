// Upserts site content (programs, principles) from supabase/seed/*.json into Supabase.
// Usage: node --env-file=.env.local scripts/seed-content.mjs [programs|principles|pages]
// Uses the service role key (server-side only); never print it.
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const collections = {
  programs: { table: "programs", translations: "program_translations", fk: "program_id" },
  principles: { table: "principles", translations: "principle_translations", fk: "principle_id" },
  pages: { table: "pages", translations: "page_translations", fk: "page_id" },
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const requested = process.argv[2] ? [process.argv[2]] : Object.keys(collections);

for (const name of requested) {
  const cfg = collections[name];
  if (!cfg) throw new Error(`Unknown collection "${name}"`);
  const items = JSON.parse(
    await readFile(new URL(`../supabase/seed/${name}.json`, import.meta.url), "utf8"),
  );

  for (const { translations, items: children = [], ...item } of items) {
    const { data, error } = await supabase
      .from(cfg.table)
      .upsert(item, { onConflict: "slug" })
      .select("id")
      .single();
    if (error) throw new Error(`${cfg.table}/${item.slug}: ${error.message}`);

    const rows = Object.entries(translations).map(([locale, t]) => ({
      [cfg.fk]: data.id,
      locale,
      ...t,
    }));
    const { error: tError } = await supabase
      .from(cfg.translations)
      .upsert(rows, { onConflict: `${cfg.fk},locale` });
    if (tError) throw new Error(`${cfg.translations}/${item.slug}: ${tError.message}`);

    // Child rows (pages only): page_items + page_item_translations.
    for (const { translations: itemTranslations, ...child } of children) {
      const { data: row, error: iError } = await supabase
        .from("page_items")
        .upsert({ ...child, page_id: data.id }, { onConflict: "page_id,key" })
        .select("id")
        .single();
      if (iError) throw new Error(`page_items/${item.slug}/${child.key}: ${iError.message}`);
      const itRows = Object.entries(itemTranslations).map(([locale, t]) => ({
        item_id: row.id,
        locale,
        ...t,
      }));
      const { error: itError } = await supabase
        .from("page_item_translations")
        .upsert(itRows, { onConflict: "item_id,locale" });
      if (itError) throw new Error(`page_item_translations/${child.key}: ${itError.message}`);
    }

    console.log(
      `✓ ${name}/${item.slug} (${rows.length} locales${children.length ? `, ${children.length} items` : ""})`,
    );
  }
}
