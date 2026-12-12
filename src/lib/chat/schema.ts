import { z } from "zod";
import { locales } from "@/i18n/config";
import { CHAT_LIMITS } from "./config";

export const chatMessageSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("user"),
    content: z.string().trim().min(1).max(CHAT_LIMITS.maxUserChars),
  }),
  z.object({
    role: z.literal("assistant"),
    content: z.string().trim().min(1).max(CHAT_LIMITS.maxAssistantChars),
  }),
]);

export type ChatMessage = z.infer<typeof chatMessageSchema>;

/** Body of POST /api/chat. Nothing here is stored. */
export const chatRequestSchema = z
  .object({
    locale: z.enum(locales),
    messages: z.array(chatMessageSchema).min(1).max(CHAT_LIMITS.maxMessages),
    turnstileToken: z.string().max(4096).optional(),
  })
  .refine((body) => body.messages.at(-1)?.role === "user", {
    message: "The last message must be the visitor's.",
  })
  .refine(
    (body) => body.messages.reduce((n, m) => n + m.content.length, 0) <= CHAT_LIMITS.maxTotalChars,
    { message: "The conversation is too long." },
  );

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** Size cap on the raw body, checked before JSON parsing. */
export const MAX_BODY_BYTES = 32 * 1024;
