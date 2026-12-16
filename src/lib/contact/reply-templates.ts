import type { ContactCategory, ContactLang } from "./classify";

/**
 * Reply drafts for the admin inbox (spec 009 part B). Davit reads, edits and sends them himself;
 * nothing is emailed automatically. Polite, short, and no promises about prices or dates.
 * Georgian uses the formal "თქვენ", Russian "Вы". The sign-off is the site brand name
 * (supabase/seed/site_settings.json).
 */

const SIGN_OFF: Record<ContactLang, string> = {
  en: "Military Psychology Training team",
  ka: "გუნდი „სამხედრო ფსიქოლოგიური ტრენინგები“",
  ru: "Команда «Военно-психологические тренинги»",
};

const GREETING: Record<ContactLang, (name: string) => string> = {
  en: (n) => `Hello ${n},`,
  ka: (n) => `მოგესალმებით, ${n},`,
  ru: (n) => `Здравствуйте, ${n},`,
};

const THANKS: Record<ContactLang, string> = {
  en: "Thank you for getting in touch.",
  ka: "გმადლობთ, რომ დაგვიკავშირდით.",
  ru: "Благодарим Вас за обращение.",
};

const CLOSING: Record<ContactLang, string> = {
  en: "Kind regards,",
  ka: "პატივისცემით,",
  ru: "С уважением,",
};

/** Body per category; `t` is the bare program title or an empty string (each language quotes it). */
const BODY: Record<ContactCategory, Record<ContactLang, (topic: string) => string>> = {
  program_inquiry: {
    en: (t) =>
      `We have received your question${t ? ` about “${t}”` : " about our programs"}. The program descriptions are available on our website. If you tell us which direction and format interest you, we will gladly answer in more detail.`,
    ka: (t) =>
      `თქვენი შეკითხვა${t ? ` პროგრამის „${t}“ შესახებ` : " ჩვენი პროგრამების შესახებ"} მივიღეთ. პროგრამების აღწერა ხელმისაწვდომია ჩვენს საიტზე. თუ მიგვითითებთ, რომელი მიმართულება და რა ფორმატი გაინტერესებთ, სიამოვნებით გიპასუხებთ უფრო დეტალურად.`,
    ru: (t) =>
      `Мы получили Ваш вопрос${t ? ` о программе «${t}»` : " о наших программах"}. Описания программ доступны на нашем сайте. Если Вы укажете, какое направление и формат Вас интересуют, мы с радостью ответим подробнее.`,
  },
  registration: {
    en: (t) =>
      `We have received your message about registration${t ? ` for “${t}”` : ""}. Please let us know the email address you used or would like to use, and which role you are registering as, so that we can help you with the next step.`,
    ka: (t) =>
      `თქვენი შეტყობინება რეგისტრაციის შესახებ${t ? ` („${t}“)` : ""} მივიღეთ. გთხოვთ, მოგვწეროთ ელფოსტის მისამართი, რომლითაც დარეგისტრირდით ან დარეგისტრირება გსურთ, და რომელი როლით, რათა შემდეგ ნაბიჯში დაგეხმაროთ.`,
    ru: (t) =>
      `Мы получили Ваше сообщение о регистрации${t ? ` («${t}»)` : ""}. Пожалуйста, сообщите адрес электронной почты, который Вы использовали или хотели бы использовать, и в какой роли Вы регистрируетесь, чтобы мы помогли Вам с дальнейшими шагами.`,
  },
  partnership: {
    en: () =>
      "We are glad of your interest in cooperation. Please send us a few words about your organisation and the kind of collaboration you have in mind, and we will review it and get back to you.",
    ka: () =>
      "გვიხარია თქვენი დაინტერესება თანამშრომლობით. გთხოვთ, მოგვწეროთ რამდენიმე სიტყვა თქვენი ორგანიზაციის და მოსალოდნელი თანამშრომლობის ფორმატის შესახებ; განვიხილავთ და დაგიბრუნდებით.",
    ru: () =>
      "Мы рады Вашему интересу к сотрудничеству. Пожалуйста, напишите несколько слов о Вашей организации и о формате сотрудничества, который Вы имеете в виду; мы рассмотрим предложение и вернёмся к Вам с ответом.",
  },
  media: {
    en: () =>
      "We have received your media request. Please tell us the outlet, the topic and the deadline you are working to, and we will get back to you as soon as we can.",
    ka: () =>
      "თქვენი მედიაშეკითხვა მივიღეთ. გთხოვთ, მიუთითოთ გამოცემა ან არხი, თემა და თქვენთვის სასურველი ვადა, და რაც შეიძლება მალე დაგიბრუნდებით.",
    ru: () =>
      "Мы получили Ваш запрос от СМИ. Пожалуйста, сообщите название издания или канала, тему и желаемый срок, и мы ответим при первой возможности.",
  },
  other: {
    en: () =>
      "We have received your message and will review it carefully. If there is any detail that would help us answer more precisely, please feel free to add it in reply.",
    ka: () =>
      "თქვენი შეტყობინება მივიღეთ და ყურადღებით განვიხილავთ. თუ არსებობს დეტალი, რომელიც პასუხის დაზუსტებაში დაგვეხმარება, გთხოვთ, დაგვიმატოთ პასუხში.",
    ru: () =>
      "Мы получили Ваше сообщение и внимательно его рассмотрим. Если есть детали, которые помогут нам ответить точнее, пожалуйста, добавьте их в ответном письме.",
  },
};

/** Subject line for the mailto link. */
const SUBJECT: Record<ContactLang, string> = {
  en: "Re: your message to Military Psychology Training",
  ka: "პასუხი თქვენს შეტყობინებაზე: სამხედრო ფსიქოლოგიური ტრენინგები",
  ru: "Ответ на Ваше сообщение: Военно-психологические тренинги",
};

export const replySubject = (lang: ContactLang): string => SUBJECT[lang];

export function replyDraft(input: {
  category: ContactCategory;
  lang: ContactLang;
  name: string;
  programTitle?: string | null;
}): string {
  const { category, lang } = input;
  const name = input.name.trim();
  const title = input.programTitle?.trim() ?? "";
  return [
    GREETING[lang](name),
    "",
    THANKS[lang],
    BODY[category][lang](title),
    "",
    CLOSING[lang],
    SIGN_OFF[lang],
  ].join("\n");
}
