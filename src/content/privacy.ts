import type { Locale } from "@/i18n/config";

/**
 * Privacy policy (audit LEG-001), simplified for the test phase (Davit, 2026-12-07):
 * no named controller or fixed retention periods that the code does not enforce yet.
 * Only promises that the code keeps are listed. Before registration reopens, extend it
 * (controller, retention, consent checkboxes) from audit/PRIVACY_POLICY_DRAFT.md.
 */
export type PrivacySection = { heading: string; paragraphs?: string[]; items?: string[] };
export type PrivacyPolicy = {
  title: string;
  lead: string;
  updatedLabel: string;
  sections: PrivacySection[];
};

export const PRIVACY_UPDATED = "2026-12-13";

const ka: PrivacyPolicy = {
  title: "კონფიდენციალურობის პოლიტიკა",
  lead: "საიტი სატესტო რეჟიმშია. ახალი რეგისტრაცია დროებით დახურულია და საიტზე არაფერი იყიდება.",
  updatedLabel: "ბოლო განახლება",
  sections: [
    {
      heading: "1. ვინ ამუშავებს მონაცემებს",
      paragraphs: [
        "მონაცემებს ამუშავებს საიტის ადმინისტრატორი. პერსონალურ მონაცემებთან დაკავშირებული ნებისმიერი საკითხით მოგვწერეთ საიტის საკონტაქტო ფორმით.",
      ],
    },
    {
      heading: "2. რატომ ვამუშავებთ",
      items: [
        "ანგარიშის შესაქმნელად და შესასვლელად;",
        "იმის დასადასტურებლად, რომ ანგარიში ეკუთვნის პირს ან ორგანიზაციას, ვისთვისაც პროგრამებია განკუთვნილი (სამხედრო მოსამსახურის შემთხვევაში, სამსახურებრივი მონაცემებით და მოწმობის ფოტოთი);",
        "საკონტაქტო მოთხოვნაზე საპასუხოდ;",
        "უსაფრთხოებისთვის და ადმინისტრატორის გადაწყვეტილებების აღრიცხვისთვის.",
      ],
    },
    {
      heading: "3. რა მონაცემებს ვაგროვებთ",
      items: [
        "ანგარიში: სახელი და გვარი, ელფოსტა, პაროლი (მხოლოდ ჰეშის სახით), ენა, ანგარიშის სტატუსი; ორგანიზაციისთვის: ტელეფონი, ორგანიზაციის სახელი, საკონტაქტო პირის თანამდებობა.",
        "სამხედრო მოსამსახურე: წოდება, ქვედანაყოფი, თანამდებობა, სამსახურებრივი ელფოსტა (არასავალდებულო), სამხედრო მოწმობის ფოტო.",
        "საკონტაქტო ფორმა: სახელი, ორგანიზაცია, ელფოსტა, შეტყობინება.",
        "ტექნიკური: მხოლოდ შესვლისთვის აუცილებელი cookie-ები. ანალიტიკას და სარეკლამო cookie-ებს არ ვიყენებთ.",
      ],
    },
    {
      heading: "4. საიტის ასისტენტი (ჩატი)",
      items: [
        "ასისტენტი პასუხობს მხოლოდ საიტის საჯარო გვერდების მიხედვით. მას არ აქვს წვდომა ანგარიშებზე, განაცხადებზე და სხვა მომხმარებლების მონაცემებზე.",
        "თქვენი კითხვები და საუბარი პასუხის შესაქმნელად იგზავნება Google-ში (Gemini API). თუ Google მიუწვდომელია და სარეზერვო ვარიანტი ჩართულია, ისინი იგზავნება Anthropic-ში (Claude API).",
        "საუბრებს არ ვინახავთ და შეტყობინებების ტექსტს ჟურნალში არ ვწერთ. საუბარი მხოლოდ თქვენი ბრაუზერის ჩანართშია და გვერდის განახლებისას ქრება.",
        "ვიყენებთ Google-ის უფასო ტარიფს. მისი პირობებით, Google-ს შეუძლია კითხვები და პასუხები გამოიყენოს თავისი პროდუქტების გასაუმჯობესებლად და მათი წაკითხვა შეუძლიათ Google-ის შემმოწმებელ ადამიანებსაც. ამიტომ ჩატში ნუ დაწერთ სახელებს, ტელეფონის ნომრებს, ჯანმრთელობის შესახებ ინფორმაციას ან სხვა პერსონალურ მონაცემებს.",
        "ბოტებისგან დასაცავად ჩატი იყენებს Cloudflare Turnstile-ს და ზღუდავს, რამდენი შეტყობინების გაგზავნა შეუძლია ერთ მისამართს.",
        "პასუხები ავტომატურად იქმნება, შეიძლება შეცდომით იყოს და არ არის სამედიცინო, ფსიქოლოგიური, იურიდიული ან სხვა პროფესიული რჩევა. მნიშვნელოვან საკითხებზე მოგვწერეთ საკონტაქტო ფორმით.",
        "ჩატი არ არის ხელმისაწვდომი ევროკავშირის, ევროპის ეკონომიკური ზონის, შვეიცარიისა და გაერთიანებული სამეფოს ვიზიტორებისთვის.",
      ],
    },
    {
      heading: "5. სამართლებრივი საფუძველი",
      paragraphs: [
        "თქვენი თანხმობა, რომელსაც ფორმის გაგზავნისას ან რეგისტრაციისას გვაძლევთ, და მომსახურების გაწევისთვის აუცილებელი დამუშავება. თანხმობის გამოხმობა ნებისმიერ დროს შეგიძლიათ; ეს არ მოქმედებს მანამდე შესრულებულ დამუშავებაზე.",
      ],
    },
    {
      heading: "6. რამდენ ხანს ვინახავთ",
      items: [
        "მოწმობის ფოტო იშლება ადმინისტრატორის გადაწყვეტილებიდან (დამტკიცება ან უარი) 7 დღეში.",
        "დანარჩენ მონაცემებს ვინახავთ მანამ, სანამ ისინი მიზნისთვის საჭიროა, ან სანამ წაშლას არ მოითხოვთ.",
      ],
    },
    {
      heading: "7. ვის აქვს წვდომა",
      paragraphs: [
        "მოწმობის ფოტოს და სამსახურებრივ მონაცემებს ხედავს მხოლოდ საიტის ადმინისტრატორი, ანგარიშის დასადასტურებლად. ფოტო იხსნება 60 წამიანი დროებითი ბმულით და ყოველი ნახვა აღირიცხება. მონაცემებს არ ვყიდით და მარკეტინგისთვის არ გადავცემთ.",
        "ტექნიკურ მომსახურებას გვიწევენ: Supabase (მონაცემთა ბაზა და ფაილები, ევროკავშირი, შვედეთი) და Vercel (ჰოსტინგი; სერვერები შეიძლება ევროკავშირის და საქართველოს გარეთ იყოს).",
        "საიტის ასისტენტისთვის ვიყენებთ Google-ს (Gemini API), Anthropic-ს (Claude API, სარეზერვო, მხოლოდ ჩართვის შემთხვევაში) და Cloudflare-ს (Turnstile, ბოტების შემოწმება); იხ. მე-4 ნაწილი.",
      ],
    },
    {
      heading: "8. თქვენი უფლებები",
      paragraphs: [
        "გაქვთ უფლება მიიღოთ ინფორმაცია და ასლი თქვენ შესახებ დამუშავებული მონაცემებისა, მოითხოვოთ მათი გასწორება, დაბლოკვა ან წაშლა, გამოიხმოთ თანხმობა და გაასაჩივროთ დამუშავება. მოთხოვნა გამოგვიგზავნეთ საკონტაქტო ფორმით. საჩივრის წარდგენა შეგიძლიათ საქართველოს პერსონალურ მონაცემთა დაცვის ზედამხედველ ორგანოში ან სასამართლოში.",
      ],
    },
    {
      heading: "9. უსაფრთხოება",
      paragraphs: [
        "კავშირი დაშიფრულია (HTTPS). ბაზაში წვდომა შეზღუდულია მწკრივის დონის პოლიტიკებით. მოწმობის ფოტოები ინახება დახურულ საცავში და მათგან იშლება მეტამონაცემები (მაგალითად, GPS).",
      ],
    },
    {
      heading: "10. ცვლილებები",
      paragraphs: [
        "პოლიტიკის ცვლილებას ამ გვერდზე გამოვაქვეყნებთ. რეგისტრაციის გახსნამდე პოლიტიკა განახლდება.",
      ],
    },
  ],
};

const en: PrivacyPolicy = {
  title: "Privacy Policy",
  lead: "This site is in test mode. New registration is temporarily closed and nothing is sold here.",
  updatedLabel: "Last updated",
  sections: [
    {
      heading: "1. Who processes your data",
      paragraphs: [
        "Your data is processed by the site administrator. For any question about personal data, write to us through the contact form on this site.",
      ],
    },
    {
      heading: "2. Why we process it",
      items: [
        "to create and sign in to your account;",
        "to verify that the account belongs to a person or organisation our programs are intended for (for service members, by service details and a photo of the military ID card);",
        "to answer contact requests;",
        "for security and to record administrator decisions.",
      ],
    },
    {
      heading: "3. What we collect",
      items: [
        "Account: full name, email, password (stored only as a hash), language, account status; for organisations: phone, organisation name, contact person's position.",
        "Service member: rank, unit, position, service email (optional), photo of the military ID card.",
        "Contact form: name, organisation, email, message.",
        "Technical: only the cookies needed to sign in. We use no analytics or advertising cookies.",
      ],
    },
    {
      heading: "4. Site assistant (chat)",
      items: [
        "The assistant answers only from the site's public pages. It has no access to accounts, applications or other members' data.",
        "Your questions and the conversation are sent to Google (Gemini API) to generate the answer. If Google is unavailable and the backup is switched on, they go to Anthropic (Claude API) instead.",
        "We do not store conversations and do not log message text. The conversation lives only in your browser tab and disappears when you reload the page.",
        "We use Google's free tier. Under its terms, Google may use questions and answers to improve its products, and human reviewers at Google may read them. So do not write names, phone numbers, health details or other personal data in the chat.",
        "To keep bots away, the chat uses Cloudflare Turnstile and limits how many messages one address can send.",
        "Answers are generated automatically, may be wrong, and are not medical, psychological, legal or other professional advice. For anything important, use the contact form.",
        "The chat is not offered to visitors from the EU, the European Economic Area, Switzerland and the United Kingdom.",
      ],
    },
    {
      heading: "5. Legal basis",
      paragraphs: [
        "Your consent, given when you submit a form or register, and processing necessary to provide the service. You may withdraw consent at any time; this does not affect processing carried out before.",
      ],
    },
    {
      heading: "6. How long we keep it",
      items: [
        "The ID card photo is deleted within 7 days of the administrator's decision (approval or rejection).",
        "Other data is kept while it is needed for its purpose, or until you ask us to delete it.",
      ],
    },
    {
      heading: "7. Who has access",
      paragraphs: [
        "Only the site administrator sees the ID card photo and service details, to verify the account. The photo opens through a temporary 60-second link and every view is logged. We do not sell your data or share it for marketing.",
        "Technical services are provided by Supabase (database and files, EU, Sweden) and Vercel (hosting; servers may be outside the EU and Georgia).",
        "The site assistant uses Google (Gemini API), Anthropic (Claude API, backup, only when switched on) and Cloudflare (Turnstile bot check); see section 4.",
      ],
    },
    {
      heading: "8. Your rights",
      paragraphs: [
        "You may obtain information about and a copy of your data, ask for it to be corrected, blocked or deleted, withdraw consent and object to processing. Send requests through the contact form. You may complain to the personal-data supervisory authority of Georgia or to a court.",
      ],
    },
    {
      heading: "9. Security",
      paragraphs: [
        "Connections are encrypted (HTTPS). Database access is restricted by row-level security policies. ID photos are kept in a private store with metadata (such as GPS) removed.",
      ],
    },
    {
      heading: "10. Changes",
      paragraphs: [
        "Changes to this policy will be published on this page. The policy will be updated before registration reopens.",
      ],
    },
  ],
};

const ru: PrivacyPolicy = {
  title: "Политика конфиденциальности",
  lead: "Сайт работает в тестовом режиме. Новая регистрация временно закрыта, на сайте ничего не продаётся.",
  updatedLabel: "Последнее обновление",
  sections: [
    {
      heading: "1. Кто обрабатывает данные",
      paragraphs: [
        "Данные обрабатывает администратор сайта. По любым вопросам о персональных данных пишите нам через контактную форму на сайте.",
      ],
    },
    {
      heading: "2. Зачем мы обрабатываем данные",
      items: [
        "для создания учётной записи и входа;",
        "чтобы подтвердить, что учётная запись принадлежит лицу или организации, для которых предназначены программы (для военнослужащих: по служебным данным и фото военного удостоверения);",
        "для ответа на обращения;",
        "для безопасности и учёта решений администратора.",
      ],
    },
    {
      heading: "3. Какие данные мы собираем",
      items: [
        "Учётная запись: имя и фамилия, email, пароль (только в виде хеша), язык, статус учётной записи; для организаций: телефон, название организации, должность контактного лица.",
        "Военнослужащий: звание, подразделение, должность, служебный email (необязательно), фото военного удостоверения.",
        "Контактная форма: имя, организация, email, сообщение.",
        "Технические: только cookie, необходимые для входа. Аналитические и рекламные cookie не используются.",
      ],
    },
    {
      heading: "4. Ассистент сайта (чат)",
      items: [
        "Ассистент отвечает только на основе публичных страниц сайта. У него нет доступа к учётным записям, заявкам и данным других пользователей.",
        "Ваши вопросы и переписка отправляются в Google (Gemini API) для создания ответа. Если Google недоступен и резервный вариант включён, они отправляются в Anthropic (Claude API).",
        "Мы не храним переписку и не записываем текст сообщений в журналы. Переписка существует только во вкладке вашего браузера и исчезает при перезагрузке страницы.",
        "Мы используем бесплатный тариф Google. По его условиям Google может использовать вопросы и ответы для улучшения своих продуктов, и их могут читать сотрудники Google. Поэтому не пишите в чат имена, телефоны, сведения о здоровье и другие персональные данные.",
        "Для защиты от ботов чат использует Cloudflare Turnstile и ограничивает число сообщений с одного адреса.",
        "Ответы создаются автоматически, могут быть ошибочными и не являются медицинской, психологической, юридической или иной профессиональной консультацией. По важным вопросам пишите через контактную форму.",
        "Чат недоступен посетителям из ЕС, Европейской экономической зоны, Швейцарии и Великобритании.",
      ],
    },
    {
      heading: "5. Правовое основание",
      paragraphs: [
        "Ваше согласие, данное при отправке формы или регистрации, и обработка, необходимая для оказания услуги. Согласие можно отозвать в любой момент; это не влияет на обработку, выполненную ранее.",
      ],
    },
    {
      heading: "6. Сроки хранения",
      items: [
        "Фото удостоверения удаляется в течение 7 дней после решения администратора (одобрение или отказ).",
        "Остальные данные хранятся, пока они нужны для своей цели, или до вашего запроса на удаление.",
      ],
    },
    {
      heading: "7. Кто имеет доступ",
      paragraphs: [
        "Фото удостоверения и служебные данные видит только администратор сайта для подтверждения учётной записи. Фото открывается по временной ссылке на 60 секунд, каждый просмотр фиксируется. Мы не продаём данные и не передаём их для маркетинга.",
        "Технические услуги предоставляют Supabase (база данных и файлы, ЕС, Швеция) и Vercel (хостинг; серверы могут находиться за пределами ЕС и Грузии).",
        "Для ассистента сайта используются Google (Gemini API), Anthropic (Claude API, резервный, только если включён) и Cloudflare (Turnstile, проверка на ботов); см. раздел 4.",
      ],
    },
    {
      heading: "8. Ваши права",
      paragraphs: [
        "Вы вправе получить информацию о своих данных и их копию, потребовать их исправления, блокирования или удаления, отозвать согласие и возразить против обработки. Направляйте запросы через контактную форму. Вы можете подать жалобу в надзорный орган Грузии по защите персональных данных или в суд.",
      ],
    },
    {
      heading: "9. Безопасность",
      paragraphs: [
        "Соединение зашифровано (HTTPS). Доступ к базе ограничен политиками на уровне строк. Фото удостоверений хранятся в закрытом хранилище, метаданные (например, GPS) удаляются.",
      ],
    },
    {
      heading: "10. Изменения",
      paragraphs: [
        "Изменения политики будут опубликованы на этой странице. До открытия регистрации политика будет обновлена.",
      ],
    },
  ],
};

export const privacyPolicy: Record<Locale, PrivacyPolicy> = { ka, en, ru };
