import { normalize } from "@/lib/bot/normalize";

/**
 * Deterministic triage of a contact request (spec 009 part B, ADR-0004): no model, no network.
 * Pure and dependency-free apart from `normalize`, so it runs on the server when a request is
 * stored and in the admin inbox for old rows that were stored before triage existed.
 */

export const CONTACT_CATEGORIES = [
  "program_inquiry",
  "registration",
  "partnership",
  "media",
  "other",
] as const;
export type ContactCategory = (typeof CONTACT_CATEGORIES)[number];

export const CONTACT_PRIORITIES = ["high", "normal"] as const;
export type ContactPriority = (typeof CONTACT_PRIORITIES)[number];

export const CONTACT_LANGS = ["ka", "en", "ru"] as const;
export type ContactLang = (typeof CONTACT_LANGS)[number];

export type Triage = {
  category: ContactCategory;
  priority: ContactPriority;
  detectedLang: ContactLang;
};

type Stem = string | { text: string; word: true };
const w = (text: string): Stem => ({ text, word: true });

/**
 * Stems per category, all three languages at once. Latin stems match at the start of a word
 * ("partner" finds "partnership", but "press" is a whole word so "pressure" does not count);
 * Georgian and Cyrillic stems match anywhere in a word because of prefixes and inflection.
 */
const STEMS: Record<Exclude<ContactCategory, "other">, Stem[]> = {
  media: [
    w("press"),
    w("media"),
    "journalist",
    "interview",
    "reporter",
    "newspaper",
    "documentary",
    "პრესა",
    "პრესის",
    "ჟურნალისტ",
    "ინტერვიუ",
    "მედია",
    "მედიის",
    "რედაქცი",
    "ტელევიზი",
    "пресс",
    "журналист",
    "интервью",
    "редакци",
    "репортаж",
    "телеканал",
    w("сми"),
  ],
  partnership: [
    "partner",
    "cooperat",
    "collaborat",
    "joint",
    "sponsor",
    "პარტნიორ",
    "თანამშრომლ",
    "ერთობლივ",
    "партнер",
    "партнёр",
    "сотрудничеств",
    "сотрудничат",
    "совместн",
    "спонсор",
  ],
  registration: [
    "register",
    "registration",
    "sign up",
    "signup",
    "enrol",
    "account",
    "log in",
    "login",
    "password",
    "რეგისტრ",
    "ანგარიშ",
    "პაროლ",
    "გავწევრიან",
    "регистр",
    "аккаунт",
    "учетн",
    "учётн",
    "логин",
    "пароль",
    "записаться",
  ],
  program_inquiry: [
    "psycholog",
    "leadership",
    w("leader"),
    "mission command",
    "course",
    "training",
    "program",
    "ფსიქოლოგ",
    "ლიდერ",
    "ამოცან",
    "კურს",
    "ტრენინგ",
    "პროგრამ",
    "психолог",
    "лидер",
    "по задач",
    "курс",
    "тренинг",
    "программ",
    "обучени",
  ],
};

/**
 * Precedence when several categories match, most specific first:
 * media > partnership > registration > program_inquiry > other.
 * A press request that mentions a course is still media; "register for the course" is a
 * registration, not a general program question. Nothing matched: "other".
 */
const PRECEDENCE = ["media", "partnership", "registration", "program_inquiry"] as const;

function matches(padded: string, stem: Stem): boolean {
  if (typeof stem !== "string") return padded.includes(` ${stem.text} `);
  // Latin stems anchor to the start of a word; Georgian and Cyrillic match inside words.
  return /^[a-z ]+$/.test(stem) ? padded.includes(` ${stem}`) : padded.includes(stem);
}

/** Script majority of the message: Georgian, Cyrillic or Latin. `fallback` when no letters. */
export function detectLang(text: string, fallback: ContactLang): ContactLang {
  let ka = 0;
  let ru = 0;
  let en = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    if ((c >= 0x10a0 && c <= 0x10ff) || (c >= 0x1c90 && c <= 0x1cbf)) ka++;
    else if (c >= 0x0400 && c <= 0x04ff) ru++;
    else if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a)) en++;
  }
  const best = Math.max(ka, ru, en);
  if (best === 0) return fallback;
  // On a tie the form language wins when it is one of the tied scripts.
  const counts: Record<ContactLang, number> = { ka, en, ru };
  if (counts[fallback] === best) return fallback;
  return ka === best ? "ka" : ru === best ? "ru" : "en";
}

export function classifyContact(input: {
  message: string;
  organization?: string | null;
  programSlug?: string | null;
  locale: ContactLang;
}): Triage {
  const padded = ` ${normalize(input.message)} `;
  let category: ContactCategory = "other";
  for (const id of PRECEDENCE) {
    if (STEMS[id].some((s) => matches(padded, s))) {
      category = id;
      break;
    }
  }
  // A program chosen in the form is a program question unless the text says something more specific.
  if (category === "other" && input.programSlug) category = "program_inquiry";

  const priority: ContactPriority =
    Boolean(input.organization?.trim()) || Boolean(input.programSlug) || category === "partnership"
      ? "high"
      : "normal";

  return { category, priority, detectedLang: detectLang(input.message, input.locale) };
}
