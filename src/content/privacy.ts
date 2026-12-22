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

export const PRIVACY_UPDATED = "2026-12-22";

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
        "იმის დასადასტურებლად, რომ ანგარიში ეკუთვნის პირს ან ორგანიზაციას, ვისთვისაც პროგრამებია განკუთვნილი (სამხედრო მოსამსახურის შემთხვევაში, სამსახურებრივი მონაცემებით და, თუ ატვირთავთ, მოწმობის ფოტოთი);",
        "საკონტაქტო მოთხოვნაზე საპასუხოდ;",
        "უსაფრთხოებისთვის და ადმინისტრატორის გადაწყვეტილებების აღრიცხვისთვის.",
      ],
    },
    {
      heading: "3. რა მონაცემებს ვაგროვებთ",
      items: [
        "ანგარიში: სახელი და გვარი, ელფოსტა, პაროლი (მხოლოდ ჰეშის სახით), ენა, ანგარიშის სტატუსი; ორგანიზაციისთვის: ტელეფონი, ორგანიზაციის სახელი, საკონტაქტო პირის თანამდებობა.",
        "სამხედრო მოსამსახურე: წოდება, ქვედანაყოფი, თანამდებობა, სამსახურებრივი ელფოსტა (არასავალდებულო), სამხედრო მოწმობის ფოტო (არასავალდებულო: მხოლოდ თქვენი სურვილით, დადასტურების დასაჩქარებლად).",
        "საკონტაქტო ფორმა: სახელი, ორგანიზაცია, ელფოსტა, შეტყობინება.",
        "ტექნიკური: მხოლოდ შესვლისთვის აუცილებელი cookie-ები. ანალიტიკას და სარეკლამო cookie-ებს არ ვიყენებთ.",
        "გვერდის სიჩქარის ანონიმური გაზომვა (Vercel Speed Insights, ჰოსტინგის პროვაიდერი): cookie-ების გარეშე, ვიზიტორის იდენტიფიცირების გარეშე.",
      ],
    },
    {
      heading: "4. სამართლებრივი საფუძველი",
      paragraphs: [
        "თქვენი თანხმობა, რომელსაც ფორმის გაგზავნისას ან რეგისტრაციისას გვაძლევთ, და მომსახურების გაწევისთვის აუცილებელი დამუშავება. თანხმობის გამოხმობა ნებისმიერ დროს შეგიძლიათ; ეს არ მოქმედებს მანამდე შესრულებულ დამუშავებაზე.",
      ],
    },
    {
      heading: "5. რამდენ ხანს ვინახავთ",
      items: [
        "მოწმობის ფოტო იშლება ადმინისტრატორის გადაწყვეტილებიდან (დამტკიცება ან უარი) 7 დღეში.",
        "დანარჩენ მონაცემებს ვინახავთ მანამ, სანამ ისინი მიზნისთვის საჭიროა, ან სანამ წაშლას არ მოითხოვთ.",
      ],
    },
    {
      heading: "6. ვის აქვს წვდომა",
      paragraphs: [
        "მოწმობის ფოტოს და სამსახურებრივ მონაცემებს ხედავს მხოლოდ საიტის ადმინისტრატორი, ანგარიშის დასადასტურებლად. ფოტო იხსნება 60 წამიანი დროებითი ბმულით და ყოველი ნახვა აღირიცხება. მონაცემებს არ ვყიდით და მარკეტინგისთვის არ გადავცემთ.",
        "ტექნიკურ მომსახურებას გვიწევენ: Supabase (მონაცემთა ბაზა და ფაილები, ევროკავშირი, შვედეთი) და Vercel (ჰოსტინგი; სერვერები შეიძლება ევროკავშირის და საქართველოს გარეთ იყოს).",
      ],
    },
    {
      heading: "7. თქვენი უფლებები",
      paragraphs: [
        "გაქვთ უფლება მიიღოთ ინფორმაცია და ასლი თქვენ შესახებ დამუშავებული მონაცემებისა, მოითხოვოთ მათი გასწორება, დაბლოკვა ან წაშლა, გამოიხმოთ თანხმობა და გაასაჩივროთ დამუშავება. მოთხოვნა გამოგვიგზავნეთ საკონტაქტო ფორმით. საჩივრის წარდგენა შეგიძლიათ საქართველოს პერსონალურ მონაცემთა დაცვის ზედამხედველ ორგანოში ან სასამართლოში.",
      ],
    },
    {
      heading: "8. უსაფრთხოება",
      paragraphs: [
        "კავშირი დაშიფრულია (HTTPS). ბაზაში წვდომა შეზღუდულია მწკრივის დონის პოლიტიკებით. მოწმობის ფოტოები ინახება დახურულ საცავში და მათგან იშლება მეტამონაცემები (მაგალითად, GPS).",
      ],
    },
    {
      heading: "9. ცვლილებები",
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
        "to verify that the account belongs to a person or organisation our programs are intended for (for service members, by service details and, if you provide it, a photo of the military ID card);",
        "to answer contact requests;",
        "for security and to record administrator decisions.",
      ],
    },
    {
      heading: "3. What we collect",
      items: [
        "Account: full name, email, password (stored only as a hash), language, account status; for organisations: phone, organisation name, contact person's position.",
        "Service member: rank, unit, position, service email (optional), photo of the military ID card (optional: only if you choose to provide it, to speed up verification).",
        "Contact form: name, organisation, email, message.",
        "Technical: only the cookies needed to sign in. We use no analytics or advertising cookies.",
        "Page speed: anonymous, cookie-less performance measurements by our hosting provider (Vercel Speed Insights), without identifying visitors.",
      ],
    },
    {
      heading: "4. Legal basis",
      paragraphs: [
        "Your consent, given when you submit a form or register, and processing necessary to provide the service. You may withdraw consent at any time; this does not affect processing carried out before.",
      ],
    },
    {
      heading: "5. How long we keep it",
      items: [
        "The ID card photo is deleted within 7 days of the administrator's decision (approval or rejection).",
        "Other data is kept while it is needed for its purpose, or until you ask us to delete it.",
      ],
    },
    {
      heading: "6. Who has access",
      paragraphs: [
        "Only the site administrator sees the ID card photo and service details, to verify the account. The photo opens through a temporary 60-second link and every view is logged. We do not sell your data or share it for marketing.",
        "Technical services are provided by Supabase (database and files, EU, Sweden) and Vercel (hosting; servers may be outside the EU and Georgia).",
      ],
    },
    {
      heading: "7. Your rights",
      paragraphs: [
        "You may obtain information about and a copy of your data, ask for it to be corrected, blocked or deleted, withdraw consent and object to processing. Send requests through the contact form. You may complain to the personal-data supervisory authority of Georgia or to a court.",
      ],
    },
    {
      heading: "8. Security",
      paragraphs: [
        "Connections are encrypted (HTTPS). Database access is restricted by row-level security policies. ID photos are kept in a private store with metadata (such as GPS) removed.",
      ],
    },
    {
      heading: "9. Changes",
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
        "чтобы подтвердить, что учётная запись принадлежит лицу или организации, для которых предназначены программы (для военнослужащих: по служебным данным и, если вы его загрузите, фото военного удостоверения);",
        "для ответа на обращения;",
        "для безопасности и учёта решений администратора.",
      ],
    },
    {
      heading: "3. Какие данные мы собираем",
      items: [
        "Учётная запись: имя и фамилия, email, пароль (только в виде хеша), язык, статус учётной записи; для организаций: телефон, название организации, должность контактного лица.",
        "Военнослужащий: звание, подразделение, должность, служебный email (необязательно), фото военного удостоверения (необязательно: только по вашему желанию, чтобы ускорить проверку).",
        "Контактная форма: имя, организация, email, сообщение.",
        "Технические: только cookie, необходимые для входа. Аналитические и рекламные cookie не используются.",
        "Скорость страниц: анонимные измерения без cookie, которые выполняет наш хостинг-провайдер (Vercel Speed Insights), без идентификации посетителей.",
      ],
    },
    {
      heading: "4. Правовое основание",
      paragraphs: [
        "Ваше согласие, данное при отправке формы или регистрации, и обработка, необходимая для оказания услуги. Согласие можно отозвать в любой момент; это не влияет на обработку, выполненную ранее.",
      ],
    },
    {
      heading: "5. Сроки хранения",
      items: [
        "Фото удостоверения удаляется в течение 7 дней после решения администратора (одобрение или отказ).",
        "Остальные данные хранятся, пока они нужны для своей цели, или до вашего запроса на удаление.",
      ],
    },
    {
      heading: "6. Кто имеет доступ",
      paragraphs: [
        "Фото удостоверения и служебные данные видит только администратор сайта для подтверждения учётной записи. Фото открывается по временной ссылке на 60 секунд, каждый просмотр фиксируется. Мы не продаём данные и не передаём их для маркетинга.",
        "Технические услуги предоставляют Supabase (база данных и файлы, ЕС, Швеция) и Vercel (хостинг; серверы могут находиться за пределами ЕС и Грузии).",
      ],
    },
    {
      heading: "7. Ваши права",
      paragraphs: [
        "Вы вправе получить информацию о своих данных и их копию, потребовать их исправления, блокирования или удаления, отозвать согласие и возразить против обработки. Направляйте запросы через контактную форму. Вы можете подать жалобу в надзорный орган Грузии по защите персональных данных или в суд.",
      ],
    },
    {
      heading: "8. Безопасность",
      paragraphs: [
        "Соединение зашифровано (HTTPS). Доступ к базе ограничен политиками на уровне строк. Фото удостоверений хранятся в закрытом хранилище, метаданные (например, GPS) удаляются.",
      ],
    },
    {
      heading: "9. Изменения",
      paragraphs: [
        "Изменения политики будут опубликованы на этой странице. До открытия регистрации политика будет обновлена.",
      ],
    },
  ],
};

export const privacyPolicy: Record<Locale, PrivacyPolicy> = { ka, en, ru };
