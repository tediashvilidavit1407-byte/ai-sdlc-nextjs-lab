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
  | "errorExists"
  | "errorWeak"
  | "errorRateLimit"
  | "errorRequired"
  | "errorIdCard"
  | "errorRegistrationClosed";

export type AuthFormState = {
  status: "idle" | "error" | "check-email" | "received" | "sent" | "done";
  message?: AuthMessageKey;
  fieldErrors?: Partial<Record<string, AuthMessageKey>>;
  values?: Record<string, string>;
};

export const initialAuthState: AuthFormState = { status: "idle" };

/**
 * Password policy (NIST SP 800-63B style): length over complexity rules.
 * - at least 10 characters, at most 72 bytes (bcrypt, used by Supabase Auth, ignores the rest);
 * - not a common/breached-pattern password and not built from the user's email name.
 */
export const PASSWORD_MIN = 10;
const PASSWORD_MAX_BYTES = 72;

const COMMON_PASSWORDS = new Set([
  "1234567890",
  "12345678910",
  "0123456789",
  "1111111111",
  "0000000000",
  "qwertyuiop",
  "qwerty1234",
  "qwerty12345",
  "password12",
  "password123",
  "password1234",
  "passw0rd123",
  "iloveyou12",
  "abcdefghij",
  "abc1234567",
  "1q2w3e4r5t",
  "1qaz2wsx3edc",
  "zaq12wsxcde",
  "aaaaaaaaaa",
  "letmein123",
  "welcome123",
  "admin12345",
  "football12",
  "monkey1234",
  "dragon1234",
  "sunshine12",
  "princess12",
  "georgia123",
  "tbilisi123",
  "sakartvelo",
]);

/** True when the password is long enough, fits bcrypt and is not trivially guessable. */
export function isStrongPassword(password: string, email = ""): boolean {
  if (password.length < PASSWORD_MIN) return false;
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return false;
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return false;
  if (/^(.)\1+$/.test(password)) return false; // one repeated character
  const name = email.split("@")[0]?.toLowerCase() ?? "";
  if (name.length >= 4 && lower.includes(name)) return false;
  return true;
}

const passwordField = z
  .string()
  .min(PASSWORD_MIN)
  .refine((p) => new TextEncoder().encode(p).length <= PASSWORD_MAX_BYTES);

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email(),
    password: passwordField,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] })
  .refine((v) => isStrongPassword(v.password, v.email), {
    path: ["password"],
    params: { weak: true },
  });

/** Role-specific registration fields (spec 007). */
const requiredText = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

export const militaryFieldsSchema = z.object({
  rank: requiredText(80),
  unit: requiredText(160),
  position: requiredText(120),
  serviceEmail: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine((v) => v === "" || z.string().email().safeParse(v).success)
    .transform((v) => v || null),
});

export const generalFieldsSchema = z.discriminatedUnion("accountKind", [
  z.object({ accountKind: z.literal("individual"), phone: optionalText(40) }),
  z.object({
    accountKind: z.literal("organization"),
    organizationName: requiredText(160),
    contactPosition: requiredText(120),
    phone: optionalText(40),
  }),
]);

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email() });

export const resetSchema = z
  .object({ password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] })
  .refine((v) => isStrongPassword(v.password), { path: ["password"], params: { weak: true } });

const fieldMessage: Record<string, AuthMessageKey> = {
  name: "errorName",
  email: "errorEmail",
  password: "errorPassword",
  confirm: "errorMatch",
  rank: "errorRequired",
  unit: "errorRequired",
  position: "errorRequired",
  serviceEmail: "errorEmail",
  organizationName: "errorRequired",
  contactPosition: "errorRequired",
  phone: "errorRequired",
};

/** Turns Zod issues into one message key per field. */
export function toFieldErrors(error: z.ZodError): AuthFormState["fieldErrors"] {
  const out: AuthFormState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0]);
    const weak = issue.code === "custom" && (issue as { params?: { weak?: boolean } }).params?.weak;
    if (fieldMessage[field] && !out[field]) out[field] = weak ? "errorWeak" : fieldMessage[field];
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
