export const LOCALES = ["ru", "en", "es", "de", "fr", "pt", "zh", "ja", "ko", "hi", "ar", "tr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ru";

export const LOCALE_FLAG_CODES: Record<Locale, string> = {
  en: "gb", ru: "ru", es: "es", de: "de", fr: "fr", pt: "pt",
  zh: "cn", ja: "jp", ko: "kr", hi: "in", ar: "sa", tr: "tr",
};

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "EN", ru: "RU", es: "ES", de: "DE", fr: "FR", pt: "PT",
  zh: "ZH", ja: "JA", ko: "KO", hi: "HI", ar: "AR", tr: "TR",
};

export const LOCALE_FULL: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  es: "Español",
  de: "Deutsch",
  fr: "Français",
  pt: "Português",
  zh: "中文",
  ja: "日本語",
  ko: "한국어",
  hi: "हिन्दी",
  ar: "العربية",
  tr: "Türkçe",
};

export const LOCALE_FLAGS: Record<Locale, string> = {
  en: "🇬🇧", ru: "🇷🇺", es: "🇪🇸", de: "🇩🇪", fr: "🇫🇷", pt: "🇵🇹",
  zh: "🇨🇳", ja: "🇯🇵", ko: "🇰🇷", hi: "🇮🇳", ar: "🇸🇦", tr: "🇹🇷",
};

export const RTL_LOCALES: ReadonlySet<Locale> = new Set(["ar"]);

export type Dict = {
  nav: { why: string; how: string; faq: string; download: string };
  hero: {
    badge: string; titleA: string; titleB: string; sub: string;
    ctaPrimary: string; ctaSecondary: string; version: string;
    stats: { v: string; l: string }[];
  };
  marquee: string[];
  how: {
    tag: string; titleA: string; titleB: string; intro: string; step: string;
    steps: { n: string; title: string; body: string }[];
  };
  why: { tag: string; titleA: string; titleB: string; items: { title: string; body: string }[] };
  faq: { tag: string; titleA: string; titleB: string; items: { q: string; a: string }[] };
  cta: { tag: string; titleA: string; titleB: string; primary: string; secondary: string };
  trial?: { tag: string; titleA: string; titleB: string; body: string; ctaPrimary: string };
  servers?: { tag: string; titleA: string; titleB: string; body: string };
  footer: { rights: string; privacy: string; terms: string; support: string };
  meta: { title: string; description: string };
};

const ru: Dict = {
  nav: { why: "Почему Wharp?", how: "Как это работает", faq: "Вопросы", download: "Скачать" },
  hero: {
    badge: "В топ-10 приложений в России",
    titleA: "Интернет", titleB: "Без границ",
    sub: "Современный VPN. Скачай, открой и включи. Без ключей, настроек и головной боли.",
    ctaPrimary: "Скачать для iOS", ctaSecondary: "Как это работает", version: "v2.4",
    stats: [
      { v: "5 сек", l: "От скачивания до сети" },
      { v: "<10мс", l: "Средний пинг" },
      { v: "4K", l: "Без буферизации" },
      { v: "50+", l: "Серверов в мире" },
    ],
  },
  marquee: ["VLESS", "Без ключей", "1 тап", "Бесплатный тест", "Российский интерфейс", "Без логов", "Шифрование", "Работает везде", "iOS · Android", "Скорость 4K"],
  how: {
    tag: "/ как это работает", titleA: "Два шага", titleB: "И ты в сети",
    intro: "Никаких ключей, конфигов и танцев с бубном. Скачай приложение — всё остальное мы уже сделали за тебя.",
    step: "Шаг",
    steps: [
      { n: "01", title: "Скачай приложение", body: "Заходишь в App Store или Google Play и ставишь wharp на смартфон." },
      { n: "02", title: "Включай VPN", body: "Открываешь приложение и жмёшь одну большую кнопку — всё работает сразу." },
    ],
  },
  why: {
    tag: "/ почему wharp", titleA: "Просто", titleB: "Быстро",
    items: [
      { title: "Технология VLESS", body: "Самый современный протокол 2026 года. Невидим для блокировок, недостижим для замедлений." },
      { title: "Никаких ключей", body: "Забудь про конфиги, VMess-ссылки и Telegram-боты с подписками. Открыл приложение — уже работает." },
      { title: "Бесплатный тест", body: "Тестовый доступ выдаётся прямо в приложении. Никаких карт, регистраций и обещаний." },
      { title: "Скорость без потерь", body: "YouTube в 4K, звонки без задержек, загрузки на полной скорости интернета. Как будто VPN и нет." },
      { title: "Работает везде", body: "Пока конкуренты ловят блокировки — wharp на VLESS продолжает работать в любой сети." },
      { title: "Ноль логов", body: "Мы не знаем кто ты, что смотришь и куда ходишь. И знать не хотим — так безопаснее." },
    ],
  },
  faq: {
    tag: "/ вопросы", titleA: "Частые", titleB: "вопросы",
    items: [
      { q: "Это правда обходит блокировки?", a: "Да. wharp построен на технологии VLESS — она специально создана так, чтобы быть незаметной для систем блокировок. Работает там, где обычные VPN уже сдались." },
      { q: "Нужно ли вводить какой-то ключ или конфиг?", a: "Нет. В этом весь смысл wharp — ты скачиваешь приложение, открываешь его и сразу получаешь рабочий тестовый доступ. Никаких ключей, ссылок и инструкций на 10 страниц." },
      { q: "Как получить тестовый доступ?", a: "Просто открой приложение после установки. Тест выдаётся автоматически — без регистрации, без карты, без email. Просто пользуйся." },
      { q: "Какая скорость?", a: "Полная скорость твоего интернета. YouTube в 4K, видеозвонки без лагов, загрузки в один поток. VLESS почти не съедает скорость." },
      { q: "Вы храните логи?", a: "Нет. Мы не пишем что ты делаешь, куда ходишь и сколько трафика тратишь. Хранить нечего — сливать нечего." },
      { q: "Сколько это стоит?", a: "Тестовый доступ — бесплатно, прямо в приложении. Дальше — копейки в месяц, без подписок-обманок и автосписаний." },
    ],
  },
  cta: { tag: "/ интернет за 3 секунды", titleA: "Скачай", titleB: "Пользуйся", primary: "Скачать для iOS", secondary: "Скачать для Android" },
  trial: {
    tag: "/ бесплатный тест",
    titleA: "Полностью бесплатный",
    titleB: "пробный доступ",
    body: "Скачай прямо сейчас — и уже через минуту будешь подключён. Без карты, без регистрации, без подписок.",
    ctaPrimary: "Скачать",
  },
  servers: {
    tag: "/ выбор серверов",
    titleA: "Серверы",
    titleB: "по всему миру",
    body: "Переключайся между нужными странами в один тап или выбирай локацию с самым низким пингом — wharp сам отсортирует серверы по скорости отклика.",
  },
  footer: { rights: "© 2026 wharp. Все права защищены.", privacy: "Конфиденциальность", terms: "Условия", support: "Поддержка" },
  meta: { title: "wharp — VLESS-приложение. Интернет без границ за 3 секунды.", description: "Скачай wharp на смартфон, нажми одну кнопку и получи весь интернет обратно. Технология VLESS, бесплатный тестовый доступ, без ключей и настроек." },
};

const en: Dict = {
  nav: { why: "Why Wharp?", how: "How it works", faq: "Questions", download: "Download" },
  hero: {
    badge: "Top-10 apps in Russia",
    titleA: "Internet", titleB: "Without borders",
    sub: "A modern VPN. Download, open and turn it on. No keys, no settings, no headaches.",
    ctaPrimary: "Download for iOS", ctaSecondary: "How it works", version: "v2.4",
    stats: [
      { v: "5 sec", l: "From install to online" },
      { v: "<10ms", l: "Average ping" },
      { v: "4K", l: "No buffering" },
      { v: "50+", l: "Servers worldwide" },
    ],
  },
  marquee: ["VLESS", "No keys", "1 tap", "Free trial", "Native interface", "No logs", "Encryption", "Works everywhere", "iOS · Android", "4K speed"],
  how: {
    tag: "/ how it works", titleA: "Two steps", titleB: "And you're online",
    intro: "No keys, no configs, no dancing around. Download the app — we've done the rest for you.",
    step: "Step",
    steps: [
      { n: "01", title: "Download the app", body: "Open the App Store or Google Play and install wharp on your phone." },
      { n: "02", title: "Turn on VPN", body: "Open the app and tap one big button — everything works instantly." },
    ],
  },
  why: {
    tag: "/ why wharp", titleA: "Simple", titleB: "Fast",
    items: [
      { title: "VLESS technology", body: "The most modern protocol of 2026. Invisible to blocks, untouchable by throttling." },
      { title: "No keys", body: "Forget configs, VMess links and Telegram bots with subscriptions. Open the app — it just works." },
      { title: "Free trial", body: "Trial access is granted right inside the app. No cards, no signups, no promises." },
      { title: "No-loss speed", body: "YouTube in 4K, calls without lag, downloads at your full internet speed. As if there's no VPN at all." },
      { title: "Works everywhere", body: "While competitors get blocked — wharp on VLESS keeps working on any network." },
      { title: "Zero logs", body: "We don't know who you are, what you watch or where you go. And we don't want to — safer that way." },
    ],
  },
  faq: {
    tag: "/ questions", titleA: "Frequent", titleB: "questions",
    items: [
      { q: "Does it really bypass blocks?", a: "Yes. wharp is built on VLESS — a technology designed to be invisible to blocking systems. It works where regular VPNs have given up." },
      { q: "Do I need to enter a key or config?", a: "No. That's the whole point of wharp — download the app, open it and get a working trial instantly. No keys, no links, no 10-page manuals." },
      { q: "How do I get trial access?", a: "Just open the app after installing. The trial is granted automatically — no signup, no card, no email. Just use it." },
      { q: "What about speed?", a: "Full speed of your internet. YouTube in 4K, video calls without lag, single-stream downloads. VLESS barely touches your throughput." },
      { q: "Do you store logs?", a: "No. We don't record what you do, where you go or how much traffic you use. Nothing to store — nothing to leak." },
      { q: "How much does it cost?", a: "Trial access is free, right inside the app. After that — pennies a month, no fake subscriptions or hidden charges." },
    ],
  },
  cta: { tag: "/ internet in 3 seconds", titleA: "Download", titleB: "Enjoy", primary: "Download for iOS", secondary: "Download for Android" },
  trial: { tag: "/ free trial", titleA: "Completely free", titleB: "trial access", body: "Download right now — and you'll be connected in a minute. No card, no signup, no subscriptions.", ctaPrimary: "Download" },
  servers: { tag: "/ server choice", titleA: "Servers", titleB: "around the world", body: "Switch between countries you need in one tap or pick the location with the lowest ping — wharp sorts servers by response speed automatically." },
  footer: { rights: "© 2026 wharp. All rights reserved.", privacy: "Privacy", terms: "Terms", support: "Support" },
  meta: { title: "wharp — VLESS app. Borderless internet in 3 seconds.", description: "Install wharp, tap one button and get the whole internet back. VLESS technology, free trial, no keys or settings." },
};

// Temporary: other locales fall back to English until full translations are added.
const es = en, de = en, fr = en, pt = en, zh = en, ja = en, ko = en, hi = en, ar = en, tr = en;

export const DICTS: Record<Locale, Dict> = { en, ru, es, de, fr, pt, zh, ja, ko, hi, ar, tr };

export function resolveLocale(input: string | undefined): Locale {
  if (!input) return DEFAULT_LOCALE;
  return (LOCALES as readonly string[]).includes(input) ? (input as Locale) : DEFAULT_LOCALE;
}

export function localePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
}
