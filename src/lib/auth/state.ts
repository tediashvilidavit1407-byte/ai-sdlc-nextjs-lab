// Zod-free form state, safe to import from client components (keeps zod out of the
// public bundle and avoids its eval probe tripping the CSP, SEC-005).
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
