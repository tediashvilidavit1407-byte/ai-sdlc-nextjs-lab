import { z } from "zod";

import type { ContactFormState } from "./state";

export { initialContactState, type ContactFormState, type ContactMessageKey } from "./state";

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  organization: z
    .string()
    .trim()
    .max(160)
    .transform((v) => v || null),
  email: z.string().trim().toLowerCase().email().max(254),
  message: z.string().trim().min(10).max(4000),
  program: z
    .string()
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/)
    .transform((v) => v || null),
});

const fieldMessage = { name: "errorName", email: "errorEmail", message: "errorMessage" } as const;

export function contactFieldErrors(error: z.ZodError): ContactFormState["fieldErrors"] {
  const out: ContactFormState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    if (field in fieldMessage) {
      const key = field as keyof typeof fieldMessage;
      out[key] ??= fieldMessage[key];
    }
  }
  return out;
}
