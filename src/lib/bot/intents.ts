/**
 * Intents as data (ADR-0004, option A). Stems are matched as substrings of the normalised text,
 * for all three languages at once, so mixed-language input works. Georgian and Russian are
 * inflected, hence stems instead of whole words. Short or ambiguous stems are marked
 * `{ word: true }` and only match a whole word. Stems must already be normalised (lowercase, no
 * punctuation). This module has no dependencies so the client widget may import its types.
 */

export type Stem = string | { text: string; word: true };

const w = (text: string): Stem => ({ text, word: true });

export const QUICK_REPLY_IDS = [
  "programs",
  "trainer",
  "principles",
  "faq",
  "contact",
  "registration",
] as const;
export type QuickReplyId = (typeof QUICK_REPLY_IDS)[number];
export type QuickReply = { id: QuickReplyId; label: string };

export const PROGRAM_SLUGS = [
  "military-psychology",
  "military-leadership",
  "mission-command",
] as const;
export type ProgramSlug = (typeof PROGRAM_SLUGS)[number];

export type SimpleIntentId =
  | "greeting"
  | "help"
  | "programs"
  | "trainer"
  | "principles"
  | "faq"
  | "contact"
  | "registration"
  | "privacy"
  | "pricing"
  | "schedule";
export type IntentId = SimpleIntentId | "program" | "principle" | "unknown";

export type IntentDef = {
  id: SimpleIntentId;
  /** Lower tier wins: 3 specific topics, 4 general lists, 5 small talk. Program (1) and principle (2) sit above. */
  tier: 3 | 4 | 5;
  stems: Stem[];
};

/** Declaration order is the last tie-breaker inside a tier. */
export const INTENTS: IntentDef[] = [
  {
    id: "pricing",
    tier: 3,
    stems: [
      "ფას",
      "ღირს",
      "ღირებულებ",
      "გადასახად",
      w("цен"),
      "цена",
      "цены",
      "цену",
      "ценам",
      "ценник",
      "стоимост",
      "сколько стоит",
      "сколько стоят",
      "оплат",
      "price",
      "pricing",
      "cost",
      w("fee"),
      w("fees"),
      "how much",
      "tuition",
    ],
  },
  {
    id: "schedule",
    tier: 3,
    stems: [
      "როდის",
      "თარიღ",
      "განრიგ",
      "ვადები",
      "ხანგრძლივობ",
      "когда",
      "дату",
      "даты",
      "дата",
      "расписан",
      "график",
      "сроки",
      "начало",
      "when",
      w("date"),
      w("dates"),
      "schedule",
      "timetable",
      "how long",
      "start date",
    ],
  },
  {
    id: "registration",
    tier: 3,
    stems: [
      "რეგისტრ",
      "ანგარიშ",
      "გავწევრიან",
      "регистр",
      "аккаунт",
      "учетн",
      "зарегистр",
      "register",
      "registration",
      "sign up",
      "signup",
      "account",
      "enrol",
    ],
  },
  {
    id: "privacy",
    tier: 3,
    stems: [
      "კონფიდენც",
      "პერსონალურ მონაცემ",
      "პირად მონაცემ",
      "მონაცემთა დაცვ",
      "конфиденц",
      "персональн",
      "личные данные",
      "защита данных",
      "privacy",
      "personal data",
      "data protection",
      "gdpr",
    ],
  },
  {
    id: "contact",
    tier: 3,
    stems: [
      "კონტაქტ",
      "დაგიკავშირდ",
      "დავუკავშირდ",
      "დაკავშირებ",
      "ტელეფონ",
      "ელფოსტ",
      "ელ ფოსტ",
      "მისამართ",
      "контакт",
      "связат",
      "свяжит",
      "связь",
      "телефон",
      "почта",
      "почту",
      "почты",
      "почтой",
      "адрес",
      "написат",
      "contact",
      "phone",
      "email",
      "e mail",
      "address",
      w("reach"),
      "get in touch",
    ],
  },
  {
    id: "trainer",
    tier: 3,
    stems: [
      "ტრენერ",
      "ინსტრუქტორ",
      "ლექტორ",
      "ვინ ასწავლ",
      "ვინ ატარებს",
      "тренер",
      "инструктор",
      "преподавател",
      "кто преподае",
      "кто преподаё",
      "кто обучает",
      "trainer",
      "instructor",
      "teacher",
      "who teaches",
      "who trains",
      "lecturer",
    ],
  },
  {
    id: "programs",
    tier: 4,
    stems: [
      "პროგრამ",
      "კურს",
      "программ",
      "курс",
      "обучени",
      "program",
      "course",
      "courses",
      "what do you offer",
      "что вы предлагаете",
      "რას სთავაზობთ",
    ],
  },
  {
    id: "principles",
    tier: 4,
    stems: [
      "პრინციპ",
      "როგორ მუშაობს",
      "მიდგომა",
      "принцип",
      "как это работает",
      "как вы работаете",
      "подход",
      "principle",
      "how it works",
      "how do you work",
      "approach",
    ],
  },
  {
    id: "faq",
    tier: 4,
    stems: [
      "ხშირად დასმულ",
      "ხშირი კითხვ",
      "კითხვა პასუხ",
      "часто задава",
      "частые вопрос",
      "вопрос ответ",
      w("faq"),
      w("faqs"),
      "frequently asked",
      "common questions",
    ],
  },
  {
    id: "help",
    tier: 5,
    stems: [
      "დახმარ",
      "რით შეგიძლია",
      "რა შეგიძლია",
      "რას აკეთებ",
      "помощ",
      "помоги",
      "чем можете",
      "чем вы можете",
      "помочь",
      "что ты умеешь",
      "что вы умеете",
      "help",
      "what can you",
      "how can you",
    ],
  },
  {
    id: "greeting",
    tier: 5,
    stems: [
      "გამარჯობ",
      "გაუმარჯოს",
      "სალამი",
      "მოგესალმებ",
      "დილა მშვიდობის",
      "საღამო მშვიდობის",
      "привет",
      "здравствуй",
      "добрый день",
      "доброе утро",
      "добрый вечер",
      w("hello"),
      w("hi"),
      w("hey"),
      "good morning",
      "good afternoon",
      "good evening",
    ],
  },
];

/** Stems that select one specific program page. */
export const PROGRAM_STEMS: Record<ProgramSlug, Stem[]> = {
  "military-psychology": ["ფსიქოლოგ", "психолог", "psycholog"],
  "military-leadership": ["ლიდერ", "лидер", "leader"],
  "mission-command": ["ამოცან", "по задач", "mission command"],
};
