import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { CLAUDE_MODEL } from "../config";
import type { Attempt, ProviderInput } from "./types";

/** Claude fallback. Built only when ANTHROPIC_API_KEY is set (otherwise never called). */
export function anthropicAttempts(apiKey: string, input: ProviderInput): Attempt[] {
  const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 1 });
  return [
    {
      label: `anthropic:${CLAUDE_MODEL}`,
      run: async function* () {
        const stream = client.messages.stream(
          {
            model: CLAUDE_MODEL,
            max_tokens: input.maxOutputTokens,
            system: input.system,
            messages: input.messages.map((m) => ({ role: m.role, content: m.content })),
            // A short site Q&A: low effort keeps answers fast and cheap.
            output_config: { effort: "low" },
          },
          { signal: input.signal },
        );
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            yield event.delta.text;
          }
        }
      },
    },
  ];
}
