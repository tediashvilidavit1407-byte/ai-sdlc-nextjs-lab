import type { Locale } from "@/i18n/config";

/**
 * Optional language-model fallback (ADR-0004, option L2). Not wired yet: the decision is L1
 * (off), so unanswered questions go to the contact form. When it is switched on, the provider must
 * only rephrase `context` (retrieved published content), with no tools and no writes.
 */
export interface LlmProvider {
  answer(input: {
    /** Rules for the model; the pipeline's LLM_SYSTEM_PROMPT. */
    system: string;
    question: string;
    locale: Locale;
    /** Public content wrapped as a data block by the pipeline. */
    context: string;
  }): Promise<string | null>;
}

export function getLlmProvider(): LlmProvider | null {
  if (process.env.BOT_LLM === "gateway") {
    // TODO(ADR-0004 L2): return a Claude Haiku provider through Vercel AI Gateway with a daily cap.
    return null;
  }
  return null;
}
