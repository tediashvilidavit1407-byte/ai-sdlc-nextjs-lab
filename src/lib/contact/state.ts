// Zod-free form state, safe to import from client components (keeps zod out of the
// public bundle and avoids its eval probe tripping the CSP, SEC-005).
export type ContactMessageKey =
  "errorFields" | "errorGeneric" | "errorName" | "errorEmail" | "errorMessage";

export type ContactFormState = {
  status: "idle" | "error" | "success";
  message?: ContactMessageKey;
  fieldErrors?: Partial<Record<"name" | "email" | "message", ContactMessageKey>>;
  values?: {
    name?: string;
    organization?: string;
    email?: string;
    message?: string;
    program?: string;
  };
};

export const initialContactState: ContactFormState = { status: "idle" };
