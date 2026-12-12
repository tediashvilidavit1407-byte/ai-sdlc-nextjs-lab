import type { ChatMessage } from "../schema";

export type ProviderInput = {
  system: string;
  messages: ChatMessage[];
  maxOutputTokens: number;
  signal: AbortSignal;
};

/** One way to get an answer (a provider + model). Yields text pieces as they arrive. */
export type Attempt = { label: string; run: () => AsyncIterable<string> };
