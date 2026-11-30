import { z } from "zod";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";

/** Message keys resolved against the `auth` dictionary on the client. */
export type AuthMessageKey =
  | "errorInvalid"
  | "errorEmailNotConfirmed"
  | "errorGeneric"
  | "errorFields"
  | "errorName"
  | "errorEmail"
  | "errorPassword"
  | "errorMatch"
  | "errorExists";

export type AuthFormState = {
  status: "idle" | "error" | "check-email";
  message?: AuthMessageKey;
  fieldErrors?: Partial<Record<"name" | "email" | "password" | "confirm", AuthMessageKey>>;
  values?: { name?: string; email?: string };
};

export const initialAuthState: AuthFormState = { status: "idle" };

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] });

const fieldMessage: Record<string, AuthMessageKey> = {
  name: "errorName",
  email: "errorEmail",
  password: "errorPassword",
  confirm: "errorMatch",
};

/** Turns Zod issues into one message key per field. */
export function toFieldErrors(error: z.ZodError): AuthFormState["fieldErrors"] {
  const out: AuthFormState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]) as keyof NonNullable<AuthFormState["fieldErrors"]>;
    if (fieldMessage[field] && !out[field]) out[field] = fieldMessage[field];
  }
  return out;
}

export function readLocale(value: FormDataEntryValue | null): Locale {
  return typeof value === "string" && hasLocale(value) ? value : defaultLocale;
}

/** Only allow same-site relative paths as redirect targets (no open redirects). */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
