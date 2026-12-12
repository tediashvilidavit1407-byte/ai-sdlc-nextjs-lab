import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { GEMINI_MODELS } from "../config";
import type { Attempt, ProviderInput } from "./types";

/** Gemini (free tier) attempts: one per model in GEMINI_MODELS, tried in order. */
export function geminiAttempts(apiKey: string, input: ProviderInput): Attempt[] {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 25_000 } });
  const contents = input.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  return GEMINI_MODELS.map((model) => ({
    label: `gemini:${model}`,
    run: async function* () {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: input.system,
          maxOutputTokens: input.maxOutputTokens,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: input.signal,
        },
      });
      for await (const chunk of stream) {
        const text = chunk.candidates?.[0]?.content?.parts
          ?.filter((p) => typeof p.text === "string" && !p.thought)
          .map((p) => p.text)
          .join("");
        if (text) yield text;
      }
    },
  }));
}
