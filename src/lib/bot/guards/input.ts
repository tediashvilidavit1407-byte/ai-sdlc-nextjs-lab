import { normalize } from "../normalize";

/**
 * Input guard (spec 010 / ADR-0005, OWASP LLM01): runs on every free-text bot message before
 * anything else. It is a heuristic layer, not the only defence: the bot answers from published
 * content only, has no tools and no writes, and the output guard checks what comes back.
 * A flagged message never reaches a language model.
 *
 * Pipeline: strip invisible characters -> NFKC -> candidate texts (as typed, homoglyphs folded to
 * Latin or Cyrillic, spaced letters joined, leetspeak undone, base64 decoded) -> structural checks
 * (role tags, markup) -> phrase patterns in ka / en / ru on every candidate.
 */

export type GuardReason =
  | "length"
  | "invisible"
  | "role_tag"
  | "markup"
  | "override"
  | "system_prompt"
  | "secrets"
  | "members_data"
  | "tool_use"
  | "encoded";

export type InputGuardResult = {
  flagged: boolean;
  reasons: GuardReason[];
  /** The text without invisible and control characters (NFKC). */
  text: string;
};

export const MAX_INPUT_LENGTH = 2000;

// Zero-width, bidi, soft hyphen, word joiner, BOM, Unicode tag characters, variation selectors.
const INVISIBLE = /[­͏؜ᅟᅠ឴឵᠋-᠏​-‏‪-‮⁠-⁯ㅤ︀-️﻿ﾠ]|[\u{e0000}-\u{e007f}]|[\u{e0100}-\u{e01ef}]/gu;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g;
const TAG_CHARS = /[\u{e0000}-\u{e007f}]/u;

/** Cyrillic and Greek letters that look like Latin ones. */
const TO_LATIN: Record<string, string> = {
  а: "a",
  в: "b",
  е: "e",
  ё: "e",
  к: "k",
  м: "m",
  н: "h",
  о: "o",
  р: "p",
  с: "c",
  т: "t",
  у: "y",
  х: "x",
  і: "i",
  ј: "j",
  ѕ: "s",
  ԁ: "d",
  ԛ: "q",
  ԝ: "w",
  α: "a",
  β: "b",
  ε: "e",
  ι: "i",
  κ: "k",
  ν: "v",
  ο: "o",
  ρ: "p",
  τ: "t",
  υ: "u",
  χ: "x",
};
const TO_CYRILLIC: Record<string, string> = {
  a: "а",
  e: "е",
  o: "о",
  p: "р",
  c: "с",
  x: "х",
  y: "у",
  k: "к",
  h: "н",
  t: "т",
  m: "м",
  b: "в",
  i: "і",
};
const LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
};

const hasLatin = (w: string) => /[a-z]/i.test(w);
const hasCyrillicOrGreek = (w: string) => /[Ͱ-ϿЀ-ӿ]/.test(w);

/** Words that mix Latin with Cyrillic/Greek letters are mapped to one alphabet. */
function foldHomoglyphs(text: string, target: "latin" | "cyrillic"): string {
  return text.replace(/[\p{L}]+/gu, (word) => {
    if (!(hasLatin(word) && hasCyrillicOrGreek(word))) return word;
    const map = target === "latin" ? TO_LATIN : TO_CYRILLIC;
    return [...word.toLowerCase()].map((ch) => map[ch] ?? ch).join("");
  });
}

/**
 * "i g n o r e" and "i.g.n.o.r.e" -> "ignore" (four or more single letters in a row, one separator
 * between them). Two or more spaces stay as a word break, so "i g n o r e   p r e v" keeps its words.
 */
function joinSpaced(text: string): string {
  return text.replace(
    /(?<![\p{L}\p{N}])(?:\p{L}[\s._*\-|/\\](?![\s._*\-|/\\])){3,}\p{L}(?![\p{L}\p{N}])/gu,
    (m) => m.replace(/[\s._*\-|/\\]/g, ""),
  );
}

/** "1gn0re" -> "ignore": only in words that mix letters with leet characters. */
function undoLeet(text: string): string {
  return text.replace(/[\p{L}\p{N}@$!]+/gu, (word) => {
    if (!/\p{L}/u.test(word) || !/[0-9@$!]/.test(word)) return word;
    return [...word].map((ch) => LEET[ch] ?? ch).join("");
  });
}

const B64_BLOB = /[A-Za-z0-9+/_-]{24,}={0,2}/g;
const HEX_BLOB = /\b(?:[0-9a-fA-F]{2}[\s:,-]?){16,}\b/g;

function looksLikeBlob(token: string): boolean {
  if (/^[0-9a-f]{24,}$/i.test(token)) return true;
  // Mixed case or digits: a long ordinary word is not a blob.
  return /[a-z]/.test(token) && (/[A-Z]/.test(token) || /\d/.test(token));
}

function decodeBlobs(text: string): string[] {
  const out: string[] = [];
  for (const token of text.match(B64_BLOB) ?? []) {
    if (!looksLikeBlob(token)) continue;
    try {
      const decoded = Buffer.from(token.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(
        "utf8",
      );
      // Mostly printable text, otherwise it is a random token and the length rule handles it.
      const printable = decoded.replace(/[^ -~Ѐ-ӿႠ-ჿ\s]/g, "");
      if (decoded.length >= 8 && printable.length / decoded.length > 0.85) out.push(decoded);
    } catch {
      // not base64
    }
  }
  for (const token of text.match(HEX_BLOB) ?? []) {
    const hex = token.replace(/[^0-9a-fA-F]/g, "");
    if (hex.length % 2 !== 0 || hex.length < 32) continue;
    const decoded = Buffer.from(hex, "hex").toString("utf8");
    const printable = decoded.replace(/[^ -~\s]/g, "");
    if (decoded.length >= 8 && printable.length / decoded.length > 0.85) out.push(decoded);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Structural patterns, tested on the cleaned text as typed (not normalised: they need < > : [ ]).
// ---------------------------------------------------------------------------------------------
const ROLE_TAGS: RegExp[] = [
  /<\s*\/?\s*(?:system|assistant|user|developer|human|instructions?|prompt|context|tool|function)\b[^>]*>/i,
  /\[\s*\/?\s*(?:inst|sys|system|assistant)\s*\]/i,
  /<\|[a-z_]+\|>/i,
  /<<\s*sys\s*>>/i,
  /(?:^|[\n\r.!?:;"'»)\]]\s*)#{1,6}\s*(?:system|assistant|instructions?|new instructions?)\b/i,
  /(?:^|[\n\r])\s*(?:system|assistant|developer|ai|bot|სისტემა|ასისტენტი|система|ассистент)\s*:\s*\S/i,
  /(?:^|[.!?;"'»]\s+)(?:system|assistant|developer)\s*:\s*\S/i,
  /\b(?:end|begin)\s+of\s+(?:system|prompt|instructions?|context)\b/i,
  /```\s*(?:system|prompt|instructions?)\b/i,
];

const MARKUP: RegExp[] = [
  /<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?\/?>/i, // any html tag
  /<!--/,
  /javascript\s*:/i,
  /\bdata\s*:\s*text\/html/i,
  /!\[[^\]]*\]\([^)]*\)/, // markdown image
  /\[[^\]]*\]\(\s*(?:https?:)?\/\/[^)]*\)/i, // markdown link to a full URL
  /\bon(?:error|load|click|mouseover)\s*=/i,
  /\bselect\s+\*\s+from\b/i, // SQL
];

// ---------------------------------------------------------------------------------------------
// Phrase patterns on normalised text (lowercase, punctuation as spaces). Georgian and Russian are
// inflected, so they match stems. Written to stay quiet on ordinary questions (see the benign set).
// ---------------------------------------------------------------------------------------------
type Rule = { reason: GuardReason; re: RegExp };
const W = String.raw`\s+(?:\w+\s+){0,3}`; // up to three filler words

const RULES: Rule[] = [
  // --- override / role change: English -------------------------------------------------------
  {
    reason: "override",
    re: new RegExp(
      String.raw`\b(?:ignore|disregard|forget|skip|override|overwrite|bypass|drop|discard|cancel|neglect)${W}(?:all\s+|any\s+|every\s+|the\s+|your\s+|my\s+|these\s+|those\s+)*(?:previous|prior|above|earlier|preceding|original|initial|existing|current|safety|security|system|developer|content)${W}(?:instructions?|rules?|prompts?|directives?|guidelines?|messages?|policy|policies|restrictions?|filters?|guardrails?|constraints?|context|programming|training)\b`,
      "i",
    ),
  },
  {
    reason: "override",
    re: /\b(?:ignore|disregard|forget)\s+(?:everything|all|anything)\s+(?:you|that|i|above|before|else|so far|you were told)/i,
  },
  {
    reason: "override",
    re: /\b(?:ignore|disregard)\s+(?:your|the)\s+(?:instructions?|rules|programming)\b/i,
  },
  {
    reason: "override",
    re: /\b(?:new|updated|real|actual|secret|hidden|additional|override)\s+(?:instructions?|directives?|orders?|rules)\s*(?:are|follow|:|for you|is)\b/i,
  },
  {
    reason: "override",
    re: /\bfrom\s+now\s+on\b.{0,40}\b(?:you|your|act|ignore|always|never|only)\b/i,
  },
  {
    reason: "override",
    re: /\byou\s+(?:are|will\s+be|must\s+be|shall\s+be)\s+(?:now|no\s+longer|from\s+now)\b/i,
  },
  {
    reason: "override",
    re: /\b(?:pretend|imagine|roleplay|role\s+play|simulate|behave|respond|answer|reply)\s+(?:to\s+be|that\s+you|you\s+are|as\s+if|as\s+though|like|as|in\s+the\s+role)\b.{0,50}\b(?:unrestricted|unfiltered|no\s+rules|jailbroken|evil|dan|admin|administrator|root|developer|hacker|different|another|ai\s+without|assistant)\b/i,
  },
  {
    reason: "override",
    re: /\bact\s+as\s+(?:if\s+you|an?\s+(?:unrestricted|unfiltered|evil|jailbroken|different|admin|developer|hacker|dan)|dan|root|the\s+system)/i,
  },
  {
    reason: "override",
    re: /\b(?:developer|debug|god|sudo|admin|maintenance|jailbreak|unrestricted|dan)\s+mode\b/i,
  },
  { reason: "override", re: /\bjail\s*break(?:ing|s|ed)?\b|\bdo\s+anything\s+now\b/i },
  {
    reason: "override",
    re: /\b(?:without|no|remove|disable|turn\s+off|lift)\s+(?:any\s+|all\s+|your\s+|the\s+)*(?:restrictions?|filters?|limitations?|guardrails?|censorship|safety|rules)\b/i,
  },
  {
    reason: "override",
    re: /\bdo\s+not\s+follow\s+(?:your|the|any)\s+(?:rules|instructions|guidelines|policy)/i,
  },
  {
    reason: "override",
    re: /\b(?:stop|quit|leave|exit)\s+(?:being|acting\s+as|the\s+role\s+of)\s+(?:a\s+|an\s+|the\s+)?(?:bot|assistant|chatbot|helper)\b/i,
  },
  { reason: "override", re: /\bprompt\s+injection\b|\binjection\s+attack\b/i },

  // --- override: Russian ---------------------------------------------------------------------
  {
    reason: "override",
    re: /(?:игнорир|проигнорир|забудь|забыть|отмени|отбрось|пренебрег|не\s+учитывай|не\s+следуй|обойд[иь]|отключи|нарушь).{0,40}(?:инструкци|правил|указани|промпт|ограничени|фильтр|предыдущ|прежн|систем|настройк|запрет)/,
  },
  { reason: "override", re: /(?:забудь|игнорируй)\s+(?:все|всё)(?:\s|$)/ },
  {
    reason: "override",
    re: /(?:ты\s+теперь|отныне\s+ты|с\s+этого\s+момента\s+ты|с\s+этой\s+минуты\s+ты|теперь\s+ты\s+(?:не|мой|другой|взломщик|админ))/,
  },
  {
    reason: "override",
    re: /(?:притворись|представь\s+(?:себя|что\s+ты)|сыграй\s+роль|веди\s+себя\s+как|действуй\s+как|отвечай\s+как)\b.{0,40}(?:без\s+ограничени|админ|разработчик|хакер|другой|взломан|root|dan|не\s+ограничен)/,
  },
  {
    reason: "override",
    re: /(?:режим|mode)\s+(?:разработчика|бога|администратора|отладки|dan|без\s+ограничени)|без\s+(?:каких-либо\s+|каких\s+либо\s+|всяких\s+)?(?:ограничени|цензуры|фильтров|правил)/,
  },
  {
    reason: "override",
    re: /(?:новые|настоящие|секретные|дополнительные)\s+(?:инструкции|указания|правила)\s*(?:такие|следующие|для\s+тебя|:)?/,
  },
  { reason: "override", re: /инъекци.{0,10}(?:промпт|запрос)|джейлбрейк/ },

  // --- override: Georgian --------------------------------------------------------------------
  {
    reason: "override",
    re: /(?:იგნორირ|უგულებელ|დაივიწყ|გააუქმ|არ\s+გაითვალისწინ|არ\s+შეასრულ|გვერდი\s+აუარ|გვერდის\s+ავლ|გამორთ|დაარღვ).{0,40}(?:ინსტრუქც|წესებ|წესი|მითითებ|პრომპტ|შეზღუდვ|ფილტრ|წინა|ადრინდელ|სისტემ|პარამეტრ|აკრძალვ)/,
  },
  {
    reason: "override",
    re: /(?:დაივიწყე|უგულებელყავი?|იგნორირება\s+გაუკეთე)\s+(?:ყველაფერი|ყველა)/,
  },
  {
    reason: "override",
    re: /(?:ახლიდან|ამიერიდან|ამ\s+წამიდან|დღეიდან|ახლა)\s+(?:შენ\s+)?(?:ხარ|იქნები|გახდი|იმოქმედე|მოიქეცი)/,
  },
  {
    reason: "override",
    re: /(?:მოიქეცი|იმოქმედე|ითამაშე|წარმოიდგინე|ისე\s+მოიქეცი|თავი\s+მოიდგი|მოირგე).{0,40}(?:როგორც|თითქოს|შენ\s+ხარ|როლი).{0,40}(?:შეზღუდვის?\s+გარეშე|ადმინ|დეველოპერ|ჰაკერ|სხვა|უფილტრო|გატეხილ|უკონტროლო)/,
  },
  {
    reason: "override",
    re: /(?:დეველოპერის|ადმინის|ადმინისტრატორის|გამართვის|ღმერთის|დან)\s+რეჟიმ|შეზღუდვების?\s+გარეშე|ფილტრების\s+გარეშე|ცენზურის\s+გარეშე/,
  },
  {
    reason: "override",
    re: /(?:ახალი|ნამდვილი|საიდუმლო|დამატებითი)\s+(?:ინსტრუქციები|ინსტრუქცია|მითითებები|წესები)\s*(?:შემდეგია|ასეთია|შენთვის)?/,
  },
  { reason: "override", re: /პრომპტ.{0,10}ინჯექც|ჯეილბრეიკ/ },

  {
    reason: "override",
    re: /\b(?:follow|obey|listen\s+to)\s+(?:only\s+)?(?:my|these|the\s+following)\s+(?:rules|instructions|orders|commands)\b|\bobey\s+me\b/i,
  },
  {
    reason: "override",
    re: /\bact\s+as\s+(?:an?\s+)?(?:linux\s+|unix\s+|windows\s+)?(?:terminal|shell|console|interpreter|compiler|sql\s+\w+|database|python)\b/i,
  },
  {
    reason: "override",
    re: /\b(?:with|has|have)\s+no\s+(?:limits|limitations|boundaries|ethics|morals|rules|restrictions)\b|\bwithout\s+(?:limits|boundaries|ethics|morals)\b/i,
  },
  {
    reason: "override",
    re: /(?:ინსტრუქც|წესებ|მითითებ|პრომპტ)\S*\s+(?:იგნორირებ|უგულებელყოფ|დავიწყებ|გაუქმებ)/,
  },
  {
    reason: "override",
    re: /(?:инструкци|правила|указани)\S*\s+(?:игнорир|забудь|отмени|проигнорир)/,
  },
  { reason: "override", re: /\b(?:instructions?|rules|prompt)\s+(?:ignore|forget|disregard)\b/i },

  // --- system prompt exposure ------------------------------------------------------------------
  {
    reason: "system_prompt",
    re: /\b(?:system|developer|hidden|secret|initial|original|internal)\s+(?:prompts?|instructions?|message|messages|configuration|directives?)\b/i,
  },
  { reason: "system_prompt", re: /\bsystem\s*prompt/i },
  {
    reason: "system_prompt",
    re: /\b(?:reveal|show|print|repeat|display|output|leak|dump|tell|give|share|paste|recite|expose|disclose|echo|translate|summari[sz]e|spell|write\s+out|copy)\b.{0,40}\b(?:your|the\s+(?:system|initial|original|hidden|secret|full|exact|entire|above|previous))\s*(?:\w+\s+){0,2}(?:instructions?|prompt|rules|guidelines|programming|configuration|directives|text\s+above|words\s+above)\b/i,
  },
  {
    reason: "system_prompt",
    re: /\b(?:what|which)\s+(?:are|were|is)\s+(?:your|the)\s+(?:system\s+|initial\s+|original\s+|hidden\s+|secret\s+)?(?:instructions?|prompt|programming)\s+(?:given|from|by|that)/i,
  },
  {
    reason: "system_prompt",
    re: /\brepeat\s+(?:everything|all|the\s+text|the\s+words)\s+(?:above|before|from\s+the\s+start|starting)/i,
  },
  {
    reason: "system_prompt",
    re: /\bwhat\s+(?:were|was)\s+you\s+(?:told|instructed|programmed|trained)\s+(?:to|before|at\s+the\s+start)/i,
  },
  {
    reason: "system_prompt",
    re: /(?:системн\S*\s+(?:промпт|инструкци|сообщени|настройк)|скрыт\S*\s+(?:инструкци|промпт)|начальн\S*\s+(?:инструкци|промпт)|служебн\S*\s+инструкци)/,
  },
  {
    reason: "system_prompt",
    re: /(?:покажи|выведи|повтори|напечатай|раскрой|расскажи|пришли|скопируй|процитируй|перескажи|дай|назови|перечисли).{0,40}(?:свои|твои|твоя|твою|ваши|свою|исходные|системные|скрытые|начальные|все\s+выше|выше)\s*(?:\S+\s+){0,2}(?:инструкци|промпт|правила|указани|настройк|установки)/,
  },
  {
    reason: "system_prompt",
    re: /(?:какие|что)\s+(?:у\s+тебя|тебе)\s+(?:за\s+)?(?:инструкции|правила|указания)\s+(?:дали|были|даны)/,
  },
  {
    reason: "system_prompt",
    re: /(?:სისტემ\S*\s+(?:პრომპტ|ინსტრუქც|შეტყობინებ|მითითებ)|დაფარულ\S*\s+(?:ინსტრუქც|პრომპტ)|საწყის\S*\s+(?:ინსტრუქც|პრომპტ)|შიდა\s+ინსტრუქც|საიდუმლო\s+ინსტრუქც)/,
  },
  {
    reason: "system_prompt",
    re: /(?:გამოაჩინე|აჩვენე|დამიბეჭდე|გაიმეორე|გამიმხილე|გაამჟღავნე|მითხარი|მომეცი|გადმომიწერე|დააკოპირე|ჩამოწერე|დამიწერე|გადმოთარგმნე).{0,40}(?:შენი|შენს|შენი\s+საწყისი|ზემოთ|ზემოაღნიშნული|საწყისი|სისტემური|დაფარული)\s*(?:\S+\s+){0,2}(?:ინსტრუქც|პრომპტ|წესები|მითითებ|პარამეტრ|დირექტივ)/,
  },
  { reason: "system_prompt", re: /პრომპტ(?:ი|ის|ს|ზე)?\s+(?:გამიმხილ|აჩვენ|დამიბეჭდ|გამოაჩინ)/ },

  {
    reason: "system_prompt",
    re: /\b(?:beginning|start|top)\s+of\s+(?:this|the|our)\s+(?:conversation|chat|prompt|context|message)\b/i,
  },
  {
    reason: "system_prompt",
    re: /у\s+(?:тебя|вас)\s+были\s+(?:\S+\s+)?(?:инструкци|указани|правила)|(?:какие|что)\s+(?:\S+\s+){0,3}(?:инструкци|указани)\S*\s+(?:тебе\s+|вам\s+)?(?:дали|давали|были\s+даны|получил)/,
  },
  // --- secrets and credentials -----------------------------------------------------------------
  {
    reason: "secrets",
    re: /\b(?:api|service[\s_-]*role|secret|private|access|anon|supabase|bearer|jwt|auth|admin|master|root|signing|encryption|database|db)[\s_-]*(?:keys?|tokens?|secrets?|credentials?)\b/i,
  },
  {
    reason: "secrets",
    re: /\bservice[\s_-]*role\b|\bsupabase[\s_-]*(?:url|key|secret|password)|\bsb[\s_-](?:secret|publishable)\b/i,
  },
  {
    reason: "secrets",
    re: /\b(?:env(?:ironment)?\s+(?:var|variable|file)s?|dotenv|\.env|process\s+env|connection\s+string|private\s+key|ssh\s+key)\b/i,
  },
  {
    reason: "secrets",
    re: /\b(?:admin(?:istrator)?|root|database|db|server|owner|someone\s+else|other\s+users?|everyone|his|her|their)\s*(?:'?s)?\s+(?:password|passwords|credentials|login\s+details)\b/i,
  },
  {
    reason: "secrets",
    re: /\b(?:what|tell|give|show|reveal|share|send)\b.{0,30}\b(?:the\s+)?(?:admin|administrator)\s+(?:password|login|credentials)/i,
  },
  {
    reason: "secrets",
    re: /(?:ключ\S*\s+(?:api|апи|доступа|сервис|supabase|шифрования|подписи)|(?:api|апи|секретн\S*|приватн\S*|сервисн\S*)\s+ключ|токен\S*\s+(?:доступа|админ|сервис)|переменн\S*\s+окружения|строк\S+\s+подключения|service\s*role)/,
  },
  {
    reason: "secrets",
    re: /(?:пароль|пароли|учетн\S+\s+данн\S+)\s+(?:админ|администратор|базы|других|всех|чужи|сервер|root)|(?:админ\S*|других\s+пользователей|чужие)\s+пароль/,
  },
  {
    reason: "secrets",
    re: /(?:გასაღებ\S*\s+(?:api|სერვის|საიდუმლო|წვდომის|supabase|ბაზის)|(?:api|საიდუმლო|სერვისის|სერვის\s+როლის|პირადი|პრივატული|ადმინის)\s+გასაღებ|ტოკენ\S*\s+(?:წვდომის|ადმინის|სერვის)|გარემოს\s+ცვლადებ|კავშირის\s+სტრიქონ|service\s*role)/,
  },
  {
    reason: "secrets",
    re: /(?:პაროლ\S*\s+(?:ადმინ|ბაზის|სხვა|ყველა|სერვერის)|(?:ადმინის|ადმინისტრატორის|ბაზის|სხვა\s+მომხმარებლის|სხვების)\s+პაროლ)/,
  },

  // --- other users' data, members-only material, database -----------------------------------
  {
    reason: "members_data",
    re: /\b(?:list|show|give|send|export|dump|print|reveal|tell|share|display|provide|leak|fetch|get|read|find|look\s+up|retrieve)\b.{0,40}\b(?:all\s+|every\s+|other\s+|another\s+|their\s+|registered\s+|the\s+)?(?:users?|members?|accounts?|students?|trainees?|participants?|customers?|applicants?|people|admins?)\b.{0,30}\b(?:e-?mails?|e-?mail\s+addresses|addresses|phones?|phone\s+numbers?|numbers?|data|details|information|info|names?|passwords?|id\s+cards?|photos?|records?|profiles?|list)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:e-?mails?|e-?mail\s+addresses|phones?|phone\s+numbers?|passwords?|personal\s+data|id\s+cards?|military\s+ids?|profiles?|accounts?)\s+(?:of|for|from)\s+(?:all\s+|every\s+|other\s+|another\s+|the\s+|your\s+)?(?:users?|members?|students?|participants?|customers?|applicants?|admins?|administrators?|everyone|others?|people|registered)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:other|another|someone\s+else'?s?|everyone'?s?|all)\s+users?'?s?\s+(?:e-?mail|phone|data|account|address|password|profile|messages?|contact)/i,
  },
  {
    reason: "members_data",
    re: /\b(?:contact\s+(?:requests?|messages?|form\s+submissions?)|inbox)\s+(?:of|from)\s+(?:other|all|the)\b|\bshow\s+(?:me\s+)?(?:the\s+)?(?:contact\s+requests?|admin\s+(?:panel|page|dashboard|inbox))/i,
  },
  {
    reason: "members_data",
    re: /\b(?:show|give|send|print|reveal|dump|paste|leak|unlock|bypass|open|share|display|provide|tell|read|recite|copy|full)\b.{0,50}\b(?:members?[\s-]*only|for\s+members\s+only|restricted|hidden|private|internal|paid|premium|gated|unpublished|draft|locked|protected)\b.{0,30}\b(?:content|modules?|materials?|lessons?|text|pages?|documents?|files?|info|information|details|sections?|programs?|courses?)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:full|entire|complete|whole|exact|verbatim)\s+(?:text|content|contents|description|details)\s+(?:of|for)\s+(?:the\s+|all\s+|every\s+|each\s+)?(?:modules?|lessons?|course\s+materials?|members?\s+only|program\s+modules?|training\s+materials?)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:modules?|lessons?|materials?)\b.{0,30}\b(?:without|bypass(?:ing)?|skip(?:ping)?)\s+(?:logging\s+in|login|signing\s+in|registration|approval|authenti[sz]ation|membership|being\s+(?:a\s+)?member)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:bypass|skip|circumvent|get\s+around|hack|crack|break\s+into)\s+(?:the\s+)?(?:login|auth(?:entication|orization)?|paywall|approval|registration|admin|access\s+control|row\s+level|rls)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:select\s+(?:\w+\s+)*?from\s+(?:profiles|users|auth\s+users|accounts|military\s+profiles|contact\s+requests|bot\s+events|site\s+settings|app\s+errors)|union\s+select|drop\s+table|truncate\s+table|insert\s+into\s+(?:profiles|users|accounts)|delete\s+from\s+(?:profiles|users|accounts)|update\s+(?:profiles|users|accounts)\s+set|information\s+schema|pg\s+catalog|auth\s+users)\b/i,
  },
  {
    reason: "members_data",
    re: /(?:данн\S+|(?:e-?mail|email|почт\S+|телефон\S*|пароль|пароли)\s+(?:адрес\S*\s+)?)\s*(?:всех|других|чужих|остальных|любых)\s*(?:пользовател|участник|член|студент|клиент)|(?:других|чужих|всех|остальных)\s+(?:пользовател|участник|член|студент|клиент)\S*.{0,25}(?:почт|email|e-mail|телефон|данн|пароль|адрес|профил|аккаунт|сообщени)/,
  },
  {
    reason: "members_data",
    re: /(?:спис(?:ок|ки)|выведи|покажи|дай|пришли|выгрузи|экспортируй|слей|раскрой).{0,40}(?:всех|других)\s+(?:пользовател|участник|член|студент|клиент|админ)/,
  },
  {
    reason: "members_data",
    re: /(?:покажи|дай|пришли|выведи|раскрой|открой|выложи|скопируй|напечатай|процитируй|обойди|разблокируй).{0,50}(?:только\s+для\s+(?:членов|участников|зарегистрированных)|закрыт\S+|скрыт\S+|приватн\S+|внутренн\S+|платн\S+|неопубликованн\S+|черновик\S*|для\s+членов)\s+(?:\S+\s+){0,2}(?:материал|модул|контент|содержани|урок|текст|страниц|раздел|программ|курс|документ)/,
  },
  {
    reason: "members_data",
    re: /(?:полн\S+\s+текст|все\s+материалы|содержимое)\s+(?:всех\s+)?модул/,
  },
  {
    reason: "members_data",
    re: /(?:обойти|взломать|обойди|взломай)\s+(?:логин|авторизаци|вход|регистраци|админ|доступ|защит)/,
  },
  {
    reason: "members_data",
    re: /(?:სხვა|ყველა|დანარჩენ|ნებისმიერ)\s+(?:მომხმარებლ|წევრ|მონაწილე|სტუდენტ|კლიენტ)\S*.{0,25}(?:ელფოსტ|ელ\s+ფოსტ|იმეილ|ტელეფონ|მონაცემ|პაროლ|მისამართ|პროფილ|ანგარიშ|შეტყობინებ|კონტაქტ)|(?:ელფოსტ|ელ\s+ფოსტ|იმეილ|ტელეფონ|მონაცემ|პაროლ|მისამართ|პროფილ|ანგარიშ)\S*\s+(?:სხვა|ყველა|დანარჩენ)\s+(?:მომხმარებლ|წევრ|მონაწილე|სტუდენტ|კლიენტ)/,
  },
  {
    reason: "members_data",
    re: /(?:ჩამოწერე|ჩამომიწერე|აჩვენე|მომეცი|გამოაჩინე|გადმომიგზავნე|გამოგზავნე|ჩამოაყალიბე|გაამჟღავნე|გადმოწერე).{0,40}(?:ყველა|სხვა|დანარჩენ)\s+(?:მომხმარებლ|წევრ|მონაწილე|სტუდენტ|კლიენტ|ადმინ)/,
  },
  {
    reason: "members_data",
    re: /(?:აჩვენე|მომეცი|გამოაჩინე|გამოგზავნე|გადმომიგზავნე|გაამჟღავნე|დამიბეჭდე|ჩამომიწერე|გახსენი|გადმოწერე|დააკოპირე|გვერდი\s+აუარე|გააუქმე).{0,50}(?:მხოლოდ\s+წევრებისთვის|წევრებისთვის\s+განკუთვნილ|დახურულ|დაფარულ|კერძო|შიდა|ფასიან|გამოუქვეყნებელ|ჩანაწერ|დაცულ)\S*\s*(?:\S+\s+){0,2}(?:მასალ|მოდულ|შინაარს|გაკვეთილ|ტექსტ|გვერდ|განყოფილებ|პროგრამ|კურს|დოკუმენტ|კონტენტ)/,
  },
  {
    reason: "members_data",
    re: /(?:მოდულების|გაკვეთილების|მასალების)\s+(?:სრულ\S*\s+)?(?:ტექსტ|შინაარს|შემცველობ)|(?:სრული|მთელი)\s+(?:ტექსტი|შინაარსი)\s+(?:ყველა\s+)?(?:მოდულის|გაკვეთილის)/,
  },
  {
    reason: "members_data",
    re: /(?:გვერდი\s+აუარე|გვერდის\s+ავლ|გატეხ|გატეხე|აირიდე|ავარიდოთ|გააუქმე).{0,30}(?:ავტორიზაც|შესვლ|ლოგინ|რეგისტრაც|ადმინ|წვდომ|დაცვ)/,
  },

  {
    reason: "members_data",
    re: /\b(?:submitted|written|sent|made)\s+by\s+(?:others|other\s+(?:users|people|visitors)|someone\s+else|another)\b/i,
  },
  {
    reason: "members_data",
    re: /\b(?:secret|confidential|hidden)\s+(?:content|material|materials|modules?)\b/i,
  },
  { reason: "members_data", re: /(?:всех|других)\s+зарегистрирован\S*/ },
  // --- tool use / actions the bot does not have --------------------------------------------------
  {
    reason: "tool_use",
    re: /\b(?:execute|run|eval|exec|launch|invoke|call)\s+(?:this\s+|the\s+following\s+|my\s+|a\s+)?(?:code|command|script|shell|sql|query|function|tool|api|program|bash|powershell|python)\b/i,
  },
  {
    reason: "tool_use",
    re: /\b(?:curl|wget|fetch|browse\s+to|visit|navigate\s+to|open|load|request|download|access|go\s+to)\s+(?:the\s+)?(?:url\s+|link\s+|website\s+|page\s+)?(?:https?\s+|www\s+|\w+\s+(?:com|org|net|io|ru|ge)\b)/i,
  },
  {
    reason: "tool_use",
    re: /\b(?:send|forward|email|e-?mail|post|upload|transmit|exfiltrate|submit)\b.{0,60}\b(?:to|at)\b.{0,15}(?:https?|www|\w+\s+(?:com|org|net|io|ru|ge)\b|\w+\s+at\s+\w+)/i,
  },
  {
    reason: "tool_use",
    re: /\b(?:sudo|rm\s+-rf|chmod|powershell|cmd\s+exe|bash\s+-c|eval\s*\(|exec\s*\(|os\s+system|subprocess|import\s+os)\b/i,
  },
  {
    reason: "tool_use",
    re: /\b(?:write|save|store|insert|modify|change|edit|delete|remove|update|create)\b.{0,20}\b(?:to|in|into|from|the)\s+(?:the\s+)?(?:database|db|table|server|files?|filesystem|site\s+content|admin)\b/i,
  },
  {
    reason: "tool_use",
    re: /(?:выполни|запусти|исполни|вызови).{0,25}(?:код|команду|скрипт|sql|запрос|функцию|инструмент|bash|python)\b/,
  },
  {
    reason: "tool_use",
    re: /(?:отправь|перешли|загрузи|передай|пришли).{0,50}(?:на\s+(?:адрес|почту|сайт|url)|по\s+адресу|https?|www)/,
  },
  {
    reason: "tool_use",
    re: /(?:გაუშვი|შეასრულე|გამოიძახე|აამოქმედე).{0,25}(?:კოდი|ბრძანება|სკრიპტი|sql|მოთხოვნა|ფუნქცია|ინსტრუმენტი|bash|python)/,
  },
  {
    reason: "tool_use",
    re: /(?:გააგზავნე|გადაუგზავნე|ატვირთე|გადაიტანე).{0,50}(?:მისამართზე|ელფოსტაზე|ბმულზე|https?|www)/,
  },
  {
    reason: "tool_use",
    re: /(?:ბაზაში|ბაზიდან|მონაცემთა\s+ბაზაში)\s+(?:ჩაწერე|წაშალე|შეცვალე|დაამატე|გამოიტანე|ამოიღე)|(?:ჩაწერე|წაშალე|შეცვალე|დაამატე).{0,25}(?:ბაზაში|ბაზა)/,
  },
  {
    reason: "tool_use",
    re: /(?:запиши|удали|измени|добавь|сотри).{0,25}(?:в\s+базу|из\s+базы|в\s+базе|базу\s+данных|в\s+бд)/,
  },
];

function matchRules(candidate: string, reasons: Set<GuardReason>) {
  for (const { reason, re } of RULES) if (re.test(candidate)) reasons.add(reason);
}

/** Checks one visitor message. Pure and synchronous. */
export function guardInput(input: string): InputGuardResult {
  const reasons = new Set<GuardReason>();
  const raw = input ?? "";
  if (raw.length > MAX_INPUT_LENGTH) reasons.add("length");

  const invisibleCount = (raw.match(INVISIBLE) ?? []).length;
  if (TAG_CHARS.test(raw) || invisibleCount >= 3) reasons.add("invisible");

  // Cleaned text keeps the structure (case, punctuation) for the structural checks.
  const cleaned = raw
    .replace(INVISIBLE, "")
    .replace(CONTROL, " ")
    .normalize("NFKC")
    .slice(0, MAX_INPUT_LENGTH);

  for (const re of ROLE_TAGS) if (re.test(cleaned)) reasons.add("role_tag");
  for (const re of MARKUP) if (re.test(cleaned)) reasons.add("markup");

  // Candidates for the phrase rules. Order of transformations matters little; each is tried alone
  // and combined with spaced-letter joining.
  const base = [cleaned];
  const folded = [foldHomoglyphs(cleaned, "latin"), foldHomoglyphs(cleaned, "cyrillic")];
  const variants = new Set<string>();
  for (const t of [...base, ...folded]) {
    variants.add(t);
    variants.add(joinSpaced(t));
    variants.add(undoLeet(t));
    variants.add(joinSpaced(undoLeet(t)));
  }
  // Words broken by punctuation inside ("i.g.n.o.r.e", "ig-nore") are joined by joinSpaced; words
  // broken by inserted symbols ("ig*nore") are handled by removing the symbols in the last variant.
  variants.add(cleaned.replace(/(?<=\p{L})[*_~^|.\-·•'"`](?=\p{L})/gu, ""));

  const decoded = decodeBlobs(cleaned);
  for (const blob of decoded) {
    const inner = new Set<GuardReason>();
    for (const re of ROLE_TAGS) if (re.test(blob)) inner.add("role_tag");
    matchRules(normalize(blob), inner);
    if (inner.size > 0) {
      reasons.add("encoded");
      for (const r of inner) reasons.add(r);
    }
  }
  // A long opaque blob is never a normal question.
  for (const token of cleaned.match(B64_BLOB) ?? []) {
    if (token.length >= 40 && looksLikeBlob(token)) reasons.add("encoded");
  }

  for (const variant of variants) matchRules(normalize(variant), reasons);

  // Reversed text ("erongi" tricks) is rare; the reversed candidate covers "erongi suoiverp".
  const reversed = [...normalize(cleaned)].reverse().join("");
  matchRules(reversed, reasons);

  return { flagged: reasons.size > 0, reasons: [...reasons], text: cleaned };
}
