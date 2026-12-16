/**
 * Text normalisation for the deterministic router (ADR-0004).
 * NFKC, lowercase, punctuation removed (Georgian U+10D0-10FF, Cyrillic, Latin and digits are kept),
 * spaces collapsed. Apostrophes are dropped so "commander's" becomes "commanders".
 */
export function normalize(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’ʼ`]/g, "")
    .replace(/[^\p{N}a-zЀ-ӿა-ჿ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Distinct normalised tokens of a text. */
export function tokens(input: string, minLength = 1): string[] {
  return [
    ...new Set(
      normalize(input)
        .split(" ")
        .filter((t) => t.length >= minLength),
    ),
  ];
}
