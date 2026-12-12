import "server-only";
import type { ProviderName } from "../config";
import { anthropicAttempts } from "./anthropic";
import { geminiAttempts } from "./gemini";
import type { Attempt, ProviderInput } from "./types";

type Env = Record<string, string | undefined>;

/** Attempts for the given provider order (keys read from the environment, never logged). */
export function buildAttempts(
  order: ProviderName[],
  input: ProviderInput,
  env: Env = process.env,
): Attempt[] {
  return order.flatMap((name) => {
    if (name === "gemini" && env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return geminiAttempts(env.GOOGLE_GENERATIVE_AI_API_KEY, input);
    }
    if (name === "anthropic" && env.ANTHROPIC_API_KEY) {
      return anthropicAttempts(env.ANTHROPIC_API_KEY, input);
    }
    return [];
  });
}
