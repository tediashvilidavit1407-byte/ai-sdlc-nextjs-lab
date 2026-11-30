// Upserts training programs from supabase/seed/programs.json into Supabase.
// Usage: node --env-file=.env.local scripts/seed-programs.mjs
// Uses the service role key (server-side only); never print it.
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const programs = JSON.parse(
  await readFile(new URL("../supabase/seed/programs.json", import.meta.url), "utf8"),
);

for (const { translations, ...program } of programs) {
  const { data, error } = await supabase
    .from("programs")
    .upsert(program, { onConflict: "slug" })
    .select("id")
    .single();
  if (error) throw new Error(`programs/${program.slug}: ${error.message}`);

  const rows = Object.entries(translations).map(([locale, t]) => ({
    program_id: data.id,
    locale,
    ...t,
  }));
  const { error: tError } = await supabase
    .from("program_translations")
    .upsert(rows, { onConflict: "program_id,locale" });
  if (tError) throw new Error(`program_translations/${program.slug}: ${tError.message}`);

  console.log(`✓ ${program.slug} (${rows.length} locales)`);
}
