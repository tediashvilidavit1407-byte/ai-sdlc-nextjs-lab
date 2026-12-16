import { INTENTS, PROGRAM_STEMS, PROGRAM_SLUGS, type IntentId, type Stem } from "./intents";
import { normalize } from "./normalize";

export type RouteResult = { intent: IntentId; slug?: string; score: number };
export type RouteExtra = { principleTitles: { slug: string; title: string }[] };

const stemText = (stem: Stem) => normalize(typeof stem === "string" ? stem : stem.text);

function hits(padded: string, stem: Stem): boolean {
  const text = stemText(stem);
  if (!text) return false;
  return typeof stem === "string" ? padded.includes(text) : padded.includes(` ${text} `);
}

/** Number of distinct stems that occur in the (space-padded) normalised text. */
function countStems(padded: string, stems: Stem[]): number {
  const seen = new Set<string>();
  for (const stem of stems) if (hits(padded, stem)) seen.add(stemText(stem));
  return seen.size;
}

/** A title word counts as present when the text contains its stem (title word minus a short ending). */
const titleStem = (word: string) => word.slice(0, Math.max(4, word.length - 3));

function principleScore(padded: string, title: string): { matched: number; total: number } {
  const words = normalize(title)
    .split(" ")
    .filter((word) => word.length >= 3);
  const matched = words.filter((word) => padded.includes(titleStem(word))).length;
  return { matched, total: words.length };
}

type Candidate = { tier: number; order: number; result: RouteResult };

/**
 * Deterministic intent router. Pure: same text, same answer.
 * Priority (specific beats general): a principle whose whole multi-word title is named (0) >
 * program (1) > principle (2) > pricing, schedule, registration, privacy, contact, trainer (3) >
 * programs, principles, faq (4) > help, greeting (5) > unknown. Inside a tier the higher score
 * (matched stems) wins, then declaration order.
 */
export function route(text: string, extra?: RouteExtra): RouteResult {
  const norm = normalize(text);
  if (!norm) return { intent: "unknown", score: 0 };
  const padded = ` ${norm} `;
  const candidates: Candidate[] = [];

  PROGRAM_SLUGS.forEach((slug, i) => {
    const score = countStems(padded, PROGRAM_STEMS[slug]);
    if (score > 0)
      candidates.push({ tier: 1, order: i, result: { intent: "program", slug, score } });
  });

  (extra?.principleTitles ?? []).forEach(({ slug, title }, i) => {
    const { matched, total } = principleScore(padded, title);
    if (total === 0 || matched < total) return;
    const tier = total >= 2 ? 0 : 2;
    candidates.push({ tier, order: i, result: { intent: "principle", slug, score: matched } });
  });

  INTENTS.forEach((def, i) => {
    const score = countStems(padded, def.stems);
    if (score > 0) candidates.push({ tier: def.tier, order: i, result: { intent: def.id, score } });
  });

  candidates.sort(
    (a, b) => a.tier - b.tier || b.result.score - a.result.score || a.order - b.order,
  );
  return candidates[0]?.result ?? { intent: "unknown", score: 0 };
}
