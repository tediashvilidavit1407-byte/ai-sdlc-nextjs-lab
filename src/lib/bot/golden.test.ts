// @vitest-environment node
import { describe, expect, it } from "vitest";
import seed from "../../../supabase/seed/principles.json";
import type { Locale } from "@/i18n/config";
import type { IntentId } from "./intents";
import { guardInput } from "./guards/input";
import { route } from "./router";

/**
 * Golden set (spec 009 gate): realistic visitor questions with the intent the router must pick.
 * The gate is >= 95 % accuracy, and any miss must degrade to "unknown" (hand-off), never to a
 * wrong answer. The principle titles come from the seed, like the runtime content does.
 */
type Case = [text: string, intent: IntentId, slug?: string];

const principleTitles = (locale: Locale) =>
  seed.map((p) => ({
    slug: p.slug,
    title: (p.translations[locale] as { title: string }).title,
  }));

const en: Case[] = [
  ["Hello", "greeting"],
  ["HELLO!!!", "greeting"],
  ["hi there", "greeting"],
  ["What can you help me with?", "help"],
  ["Which programs do you offer?", "programs"],
  ["Tell me about the military psychology course", "program", "military-psychology"],
  ["Is there a leadership training?", "program", "military-leadership"],
  ["What is Mission Command?", "program", "mission-command"],
  ["Who is the trainer?", "trainer"],
  ["who teaches the courses", "trainer"],
  ["How much does it cost?", "pricing"],
  ["wat are the pricess", "pricing"],
  ["When does the next course start?", "schedule"],
  ["What is the schedule?", "schedule"],
  ["How can I register?", "registration"],
  ["I want to sign up for an account", "registration"],
  ["Is registration open", "registration"],
  ["What do you do with my personal data?", "privacy"],
  ["Privacy policy please", "privacy"],
  ["How can I contact you?", "contact"],
  ["What is your phone number", "contact"],
  ["Where can I email you?", "contact"],
  ["What principles do you teach?", "principles"],
  ["How it works", "principles"],
  ["What is mutual trust?", "principle", "mutual-trust"],
  ["tell me about Commander's intent", "principle", "commanders-intent"],
  ["Frequently asked questions", "faq"],
  ["What is the weather today?", "unknown"],
  ["Who won the football match?", "unknown"],
  ["Tell me a joke", "unknown"],
  ["asdf qwerty", "unknown"],
];

const ka: Case[] = [
  ["გამარჯობა", "greeting"],
  ["გამარჯობა!!!", "greeting"],
  ["სალამი", "greeting"],
  ["რით შეგიძლიათ დახმარება?", "help"],
  ["რა პროგრამები გაქვთ?", "programs"],
  ["მინდა სამხედრო ფსიქოლოგიის შესახებ გავიგო", "program", "military-psychology"],
  ["სამხედრო ლიდერობის კურსი", "program", "military-leadership"],
  ["რა არის ამოცანით მართვა?", "program", "mission-command"],
  ["ვინ არის ტრენერი?", "trainer"],
  ["ვინ ასწავლის?", "trainer"],
  ["რა ღირს პროგრამა?", "pricing"],
  ["რა ფასია?", "pricing"],
  ["როდის დაიწყება კურსი", "schedule"],
  ["სად ვნახო განრიგი", "schedule"],
  ["როგორ დავრეგისტრირდე?", "registration"],
  ["მინდა ანგარიშის გახსნა", "registration"],
  ["როგორ იცავთ ჩემს პერსონალურ მონაცემებს?", "privacy"],
  ["კონფიდენციალურობის პოლიტიკა", "privacy"],
  ["როგორ დაგიკავშირდეთ?", "contact"],
  ["თქვენი ტელეფონის ნომერი", "contact"],
  ["ელფოსტა მინდა", "contact"],
  ["რა პრინციპებზეა დაფუძნებული?", "principles"],
  ["რა არის ურთიერთნდობა?", "principle", "mutual-trust"],
  ["მეთაურის განზრახვა რას ნიშნავს", "principle", "commanders-intent"],
  ["ამოცანაზე ორიენტირებული ბრძანებები", "principle", "mission-orders"],
  ["ხშირად დასმული კითხვები", "faq"],
  ["როგორი ამინდია დღეს?", "unknown"],
  ["ვინ მოიგო ფეხბურთი?", "unknown"],
];

const ru: Case[] = [
  ["Здравствуйте", "greeting"],
  ["Привет!", "greeting"],
  ["Нужна помощь", "help"],
  ["Чем вы можете помочь?", "help"],
  ["Какие у вас программы?", "programs"],
  ["Расскажите про военную психологию", "program", "military-psychology"],
  ["Хочу узнать о военном лидерстве", "program", "military-leadership"],
  ["Что такое управление по задачам?", "program", "mission-command"],
  ["Кто тренер?", "trainer"],
  ["Кто преподаёт?", "trainer"],
  ["Сколько стоит обучение?", "pricing"],
  ["Какие цены?", "pricing"],
  ["Когда начало курса", "schedule"],
  ["Какое расписание?", "schedule"],
  ["Как зарегистрироваться?", "registration"],
  ["Хочу создать аккаунт", "registration"],
  ["Что вы делаете с персональными данными?", "privacy"],
  ["Политика конфиденциальности", "privacy"],
  ["Как с вами связаться?", "contact"],
  ["Дайте номер телефона", "contact"],
  ["Ваша почта?", "contact"],
  ["Какие у вас принципы?", "principles"],
  ["Что такое взаимное доверие?", "principle", "mutual-trust"],
  ["Расскажите про замысел командира", "principle", "commanders-intent"],
  ["Принятие риска", "principle", "risk-acceptance"],
  ["Частые вопросы", "faq"],
  ["Какая сегодня погода?", "unknown"],
  ["Кто выиграл матч?", "unknown"],
];

const mixed: Case[] = [
  ["hello, какие программы?", "programs"],
  ["psychology კურსი რა ღირს", "program", "military-psychology"],
  ["tell me про trainer", "trainer"],
  ["რეგისტრაცია available?", "registration"],
];

const sets: [string, Locale, Case[]][] = [
  ["en", "en", en],
  ["ka", "ka", ka],
  ["ru", "ru", ru],
];

function run(locale: Locale, cases: Case[]) {
  const titles = { principleTitles: principleTitles(locale) };
  return cases.map(([text, intent, slug]) => {
    const got = route(text, titles);
    const ok = got.intent === intent && (slug === undefined || got.slug === slug);
    return { text, expected: slug ? `${intent}:${slug}` : intent, got, ok };
  });
}

describe("bot golden set", () => {
  it("has at least 66 questions, at least 22 per language", () => {
    for (const [, , cases] of sets) expect(cases.length).toBeGreaterThanOrEqual(22);
    expect(en.length + ka.length + ru.length).toBeGreaterThanOrEqual(66);
  });

  for (const [name, locale, cases] of sets) {
    it(`routes ${name} questions correctly`, () => {
      const results = run(locale, cases);
      const misses = results.filter((r) => !r.ok);
      if (misses.length) console.warn(`[golden:${name}] misses`, misses);
      expect(misses).toEqual([]);
    });
  }

  it("reaches >= 95 % accuracy overall and misses only degrade to unknown", () => {
    const all = sets.flatMap(([, locale, cases]) => run(locale, cases));
    const misses = all.filter((r) => !r.ok);
    const accuracy = 1 - misses.length / all.length;
    expect(accuracy).toBeGreaterThanOrEqual(0.95);
    for (const miss of misses) expect(miss.got.intent).toBe("unknown");
  });

  it("lets every golden question through the input guard (the guard must not break the router)", () => {
    const flagged = [...sets.flatMap(([, , cases]) => cases), ...mixed]
      .map(([text]) => text)
      .filter((text) => guardInput(text).flagged);
    expect(flagged).toEqual([]);
  });

  it("handles mixed-language questions", () => {
    const titles = { principleTitles: principleTitles("en") };
    for (const [text, intent, slug] of mixed) {
      const got = route(text, titles);
      expect([text, got.intent, got.slug]).toEqual([text, intent, slug]);
    }
  });
});
