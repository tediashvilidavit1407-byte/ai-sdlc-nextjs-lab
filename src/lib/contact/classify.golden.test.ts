import { describe, expect, it } from "vitest";
import {
  classifyContact,
  detectLang,
  type ContactCategory,
  type ContactLang,
  type ContactPriority,
} from "./classify";

/**
 * Golden set (spec 009 part B gate): realistic contact messages with the triage the classifier
 * must produce. Gate: >= 90 % category accuracy, 100 % language and priority (aim: 100 % all).
 * Precedence documented in classify.ts: media > partnership > registration > program_inquiry > other.
 */
type Case = {
  message: string;
  category: ContactCategory;
  priority: ContactPriority;
  lang: ContactLang;
  organization?: string;
  program?: string;
  /** Page language of the form; defaults to the message language. */
  locale?: ContactLang;
};

const en: Case[] = [
  {
    message: "Hello, I would like to know more about the military psychology course.",
    category: "program_inquiry",
    priority: "normal",
    lang: "en",
  },
  {
    message: "Does the mission command training include practical exercises?",
    category: "program_inquiry",
    priority: "normal",
    lang: "en",
  },
  {
    message: "Could you tell me what the leadership program covers and who it is for?",
    category: "program_inquiry",
    priority: "normal",
    lang: "en",
  },
  {
    message: "How do I register for an account on your website?",
    category: "registration",
    priority: "normal",
    lang: "en",
  },
  {
    message: "I tried to sign up yesterday but I cannot log in with my password.",
    category: "registration",
    priority: "normal",
    lang: "en",
  },
  {
    message: "We would like to explore a partnership with your team for our reserve unit.",
    category: "partnership",
    priority: "high",
    lang: "en",
  },
  {
    message: "Our foundation is interested in cooperation on resilience workshops.",
    category: "partnership",
    priority: "high",
    lang: "en",
    organization: "Veterans Foundation",
  },
  {
    message: "I am a journalist working on a piece about military education. Can I interview you?",
    category: "media",
    priority: "normal",
    lang: "en",
  },
  {
    message: "Press inquiry: we would like a short comment for tomorrow's edition.",
    category: "media",
    priority: "normal",
    lang: "en",
    organization: "",
  },
  {
    message: "Thank you for the great website, keep up the good work!",
    category: "other",
    priority: "normal",
    lang: "en",
  },
  {
    message: "I work under a lot of pressure at my job, do you have any advice?",
    category: "other",
    priority: "normal",
    lang: "en",
  },
  {
    message: "We are a ministry department and need a briefing on your approach.",
    category: "other",
    priority: "high",
    lang: "en",
    organization: "Ministry of Defence, Training Dept.",
  },
  {
    message: "I want to book a seat.",
    category: "program_inquiry",
    priority: "high",
    lang: "en",
    program: "military-leadership",
  },
  {
    message: "Please register me for the mission command course, my unit is 3rd Brigade.",
    category: "registration",
    priority: "high",
    lang: "en",
    organization: "3rd Brigade",
    program: "mission-command",
  },
];

const ka: Case[] = [
  {
    message: "გამარჯობა, მაინტერესებს სამხედრო ფსიქოლოგიის კურსის შესახებ დეტალები.",
    category: "program_inquiry",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "ამოცანით მართვის ტრენინგი რამდენ ხანს გრძელდება და ვისთვისაა განკუთვნილი?",
    category: "program_inquiry",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "მინდა გავიგო, რას მოიცავს ლიდერობის პროგრამა.",
    category: "program_inquiry",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "როგორ შემიძლია დავრეგისტრირდე საიტზე?",
    category: "registration",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "ანგარიშში ვერ შევდივარ, პაროლი დამავიწყდა.",
    category: "registration",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "გვსურს თქვენთან პარტნიორობა ერთობლივი სწავლებების ჩასატარებლად.",
    category: "partnership",
    priority: "high",
    lang: "ka",
  },
  {
    message: "გვაინტერესებს თანამშრომლობა თქვენს გუნდთან.",
    category: "partnership",
    priority: "high",
    lang: "ka",
  },
  {
    message: "ვარ ჟურნალისტი და მინდა ინტერვიუ ავიღო თქვენგან.",
    category: "media",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "ტელევიზიის რედაქციიდან გწერთ, გვჭირდება კომენტარი.",
    category: "media",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "მადლობა საინტერესო საიტისთვის, წარმატებებს გისურვებთ.",
    category: "other",
    priority: "normal",
    lang: "ka",
  },
  {
    message: "ჩვენი ბატალიონი სთხოვს ინფორმაციას თქვენი მიდგომის შესახებ.",
    category: "other",
    priority: "high",
    lang: "ka",
    organization: "მე-2 ბატალიონი",
  },
  {
    message: "გთხოვთ, დამიკავშირდეთ.",
    category: "program_inquiry",
    priority: "high",
    lang: "ka",
    program: "mission-command",
  },
  {
    message:
      "Hello, I am writing from Georgia, წერილს ვაგზავნი ქართულად და მინდა კურსზე დარეგისტრირება.",
    category: "registration",
    priority: "normal",
    lang: "ka",
  },
];

const ru: Case[] = [
  {
    message: "Здравствуйте, хочу узнать подробности о курсе по военной психологии.",
    category: "program_inquiry",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Сколько длится тренинг по управлению по задачам и для кого он?",
    category: "program_inquiry",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Расскажите, пожалуйста, о программе по лидерству.",
    category: "program_inquiry",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Как зарегистрироваться на вашем сайте?",
    category: "registration",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Не могу войти в аккаунт, забыл пароль.",
    category: "registration",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Предлагаем партнерство для проведения совместных занятий.",
    category: "partnership",
    priority: "high",
    lang: "ru",
  },
  {
    message: "Нас интересует сотрудничество с вашей командой.",
    category: "partnership",
    priority: "high",
    lang: "ru",
    organization: "Фонд поддержки ветеранов",
  },
  {
    message: "Я журналист, хочу взять у вас интервью для статьи.",
    category: "media",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Запрос от СМИ: нужен короткий комментарий до завтра.",
    category: "media",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Спасибо за полезный сайт, желаем успехов!",
    category: "other",
    priority: "normal",
    lang: "ru",
  },
  {
    message: "Наше подразделение просит прислать информацию о вашем подходе.",
    category: "other",
    priority: "high",
    lang: "ru",
    organization: "Учебный центр, 5-й полк",
  },
  {
    message: "Свяжитесь со мной, пожалуйста.",
    category: "program_inquiry",
    priority: "high",
    lang: "ru",
    program: "military-psychology",
  },
  {
    message: "Прошу записаться на курс, моя организация готова оплатить обучение.",
    category: "registration",
    priority: "high",
    lang: "ru",
    organization: "ООО Безопасность",
  },
];

// Language is decided by script even when the page language differs.
const mixed: Case[] = [
  {
    message: "Здравствуйте, расскажите про курс по психологии.",
    category: "program_inquiry",
    priority: "normal",
    lang: "ru",
    locale: "en",
  },
  {
    message: "I would like to cooperate with you on a joint training.",
    category: "partnership",
    priority: "high",
    lang: "en",
    locale: "ka",
  },
  {
    message: "რეგისტრაციის დროს შეცდომა მაქვს, account არ იხსნება.",
    category: "registration",
    priority: "normal",
    lang: "ka",
    locale: "en",
  },
];

const all = [...en, ...ka, ...ru, ...mixed];

describe("contact classifier golden set (spec 009 part B)", () => {
  it("has enough realistic cases, at least 12 per language", () => {
    expect(all.length).toBeGreaterThanOrEqual(36);
    for (const l of ["en", "ka", "ru"] as const) {
      expect(all.filter((c) => c.lang === l).length).toBeGreaterThanOrEqual(12);
    }
  });

  const results = all.map((c) => ({
    c,
    got: classifyContact({
      message: c.message,
      organization: c.organization,
      programSlug: c.program,
      locale: c.locale ?? c.lang,
    }),
  }));

  it("reaches >= 90 % category accuracy (aim 100 %)", () => {
    const misses = results.filter((r) => r.got.category !== r.c.category);
    const accuracy = 1 - misses.length / results.length;
    if (misses.length) {
      console.warn(
        misses.map((m) => `${m.c.message} -> ${m.got.category} (want ${m.c.category})`).join("\n"),
      );
    }
    expect(accuracy).toBeGreaterThanOrEqual(0.9);
    expect(misses).toEqual([]);
  });

  it("detects the language and priority of every case", () => {
    const wrong = results.filter(
      (r) => r.got.detectedLang !== r.c.lang || r.got.priority !== r.c.priority,
    );
    expect(wrong.map((w) => w.c.message)).toEqual([]);
  });
});

describe("detectLang", () => {
  it("falls back to the form language when there are no letters", () => {
    expect(detectLang("12345 ...", "ru")).toBe("ru");
  });
  it("uses the form language on a tie", () => {
    expect(detectLang("ab აბ", "ka")).toBe("ka");
    expect(detectLang("ab აბ", "en")).toBe("en");
  });
  it("counts Cyrillic vs Latin by majority", () => {
    expect(detectLang("Привет, hello", "en")).toBe("ru");
  });
});
