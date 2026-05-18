export const LOCALES = ["en", "ru", "es", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "EN",
  ru: "RU",
  es: "ES",
  de: "DE",
};

export const LOCALE_FULL: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  es: "Español",
  de: "Deutsch",
};

export type Dict = {
  nav: { why: string; how: string; faq: string; download: string };
  hero: {
    badge: string;
    titleA: string;
    titleB: string;
    sub: string;
    ctaPrimary: string;
    ctaSecondary: string;
    version: string;
    stats: { v: string; l: string }[];
  };
  marquee: string[];
  how: {
    tag: string;
    titleA: string;
    titleB: string;
    intro: string;
    step: string;
    steps: { n: string; title: string; body: string }[];
  };
  why: {
    tag: string;
    titleA: string;
    titleB: string;
    items: { title: string; body: string }[];
  };
  faq: {
    tag: string;
    titleA: string;
    titleB: string;
    items: { q: string; a: string }[];
  };
  cta: { tag: string; titleA: string; titleB: string; primary: string; secondary: string };
  footer: { rights: string; privacy: string; terms: string; support: string };
  meta: { title: string; description: string };
};

const en: Dict = {
  nav: { why: "Why us", how: "How it works", faq: "FAQ", download: "Download" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Upgrade your",
    titleB: "network",
    sub: "A modern VLESS client. Connect to any server in one tap — fast, encrypted, no logs, no compromises.",
    ctaPrimary: "Download for iOS",
    ctaSecondary: "How it works",
    version: "v2.4",
    stats: [
      { v: "20ms", l: "Avg. latency" },
      { v: "1-tap", l: "Connection" },
      { v: "0", l: "Logs stored" },
      { v: "40+", l: "Locations" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1-tap connect", "Zero logs", "Encrypted", "No tracking", "Native iOS", "Self-hostable"],
  how: {
    tag: "/ how it works",
    titleA: "The shortcut",
    titleB: "to true freedom",
    intro: "Two steps. No configuration drama. No accounts, no email, no telemetry shipped back home.",
    step: "Step",
    steps: [
      { n: "01", title: "Get your config", body: "Grab a VLESS, XRAY-CORE or WireGuard link from any provider — or run your own server." },
      { n: "02", title: "Paste & connect", body: "Open wharp, paste the link or import from clipboard. One tap and you're encrypted." },
    ],
  },
  why: {
    tag: "/ why wharp",
    titleA: "Encrypted speed",
    titleB: "you can feel.",
    items: [
      { title: "One-tap connect", body: "From locked phone to fully encrypted in under a second. No menus." },
      { title: "XRAY-CORE + Reality", body: "Modern obfuscation that survives even the strictest networks." },
      { title: "WireGuard speed", body: "Built on the fastest VPN protocol in production today." },
      { title: "Zero logs", body: "We don't see what you do. Nothing to store, nothing to leak." },
      { title: "Bring your own server", body: "Compatible with any standard config. You stay in control." },
      { title: "Native iOS", body: "Built from scratch for Apple Silicon. Smooth at 120Hz." },
    ],
  },
  faq: {
    tag: "/ faq",
    titleA: "Questions,",
    titleB: "answered.",
    items: [
      { q: "Is it actually safe?", a: "Yes. wharp uses modern encryption standards (XRAY-CORE Reality, WireGuard) and stores zero personal data. All traffic is tunneled end-to-end and never touches our infrastructure." },
      { q: "Can I use my own server?", a: "Of course — that's the whole point. wharp works with any standard VLESS, XRAY or WireGuard config. Paste a link or import from clipboard and you're online." },
      { q: "Where do I get a config key?", a: "Any provider that supports XRAY-CORE or WireGuard will give you one. Or spin up your own VPS in 10 minutes — we have a guide." },
      { q: "Do you log anything?", a: "No. No traffic logs, no connection logs, no analytics on what you visit. The app sends crash reports only if you opt in." },
      { q: "How much does it cost?", a: "wharp the app is free. Server access depends on whoever provides your config — you can also self-host for the price of a small VPS." },
    ],
  },
  cta: { tag: "/ one tap to freedom", titleA: "Ready when", titleB: "you are.", primary: "Download for iOS", secondary: "Get a config key →" },
  footer: { rights: "© 2026 wharp. All rights reserved.", privacy: "Privacy", terms: "Terms", support: "Support" },
  meta: { title: "wharp — Upgrade your network. Modern VLESS client.", description: "wharp is a minimalist VLESS client built on XRAY-CORE and WireGuard. One-tap connect, zero logs, bring your own server." },
};

const ru: Dict = {
  nav: { why: "Почему мы", how: "Как это работает", faq: "Вопросы", download: "Скачать" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Прокачай свою",
    titleB: "сеть",
    sub: "Современный VLESS-клиент. Подключайся к любому серверу в одно касание — быстро, зашифровано, без логов и компромиссов.",
    ctaPrimary: "Скачать для iOS",
    ctaSecondary: "Как это работает",
    version: "v2.4",
    stats: [
      { v: "20мс", l: "Средний пинг" },
      { v: "1 тап", l: "Подключение" },
      { v: "0", l: "Логов хранится" },
      { v: "40+", l: "Локаций" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 тап", "Без логов", "Шифрование", "Без слежки", "Нативный iOS", "Свой сервер"],
  how: {
    tag: "/ как это работает",
    titleA: "Короткий путь",
    titleB: "к настоящей свободе",
    intro: "Два шага. Никаких заморочек с настройкой. Без аккаунтов, почты и телеметрии.",
    step: "Шаг",
    steps: [
      { n: "01", title: "Получи конфиг", body: "Возьми ссылку VLESS, XRAY-CORE или WireGuard у любого провайдера — или подними свой сервер." },
      { n: "02", title: "Вставь и подключись", body: "Открой wharp, вставь ссылку или импортируй из буфера. Одно касание — и ты под шифрованием." },
    ],
  },
  why: {
    tag: "/ почему wharp",
    titleA: "Зашифрованная скорость,",
    titleB: "которую чувствуешь.",
    items: [
      { title: "Подключение в 1 тап", body: "От заблокированного экрана до полного шифрования — меньше секунды. Без меню." },
      { title: "XRAY-CORE + Reality", body: "Современная обфускация, которая выдерживает самые строгие сети." },
      { title: "Скорость WireGuard", body: "Построен на самом быстром VPN-протоколе из существующих." },
      { title: "Ноль логов", body: "Мы не видим, что ты делаешь. Нечего хранить — нечего сливать." },
      { title: "Свой сервер", body: "Совместим с любым стандартным конфигом. Контроль остаётся у тебя." },
      { title: "Нативный iOS", body: "Написан с нуля под Apple Silicon. Плавно при 120 Гц." },
    ],
  },
  faq: {
    tag: "/ вопросы",
    titleA: "Вопросы,",
    titleB: "ответы.",
    items: [
      { q: "Это правда безопасно?", a: "Да. wharp использует современные стандарты шифрования (XRAY-CORE Reality, WireGuard) и не хранит никаких персональных данных. Весь трафик идёт end-to-end и никогда не касается нашей инфраструктуры." },
      { q: "Можно использовать свой сервер?", a: "Конечно — в этом весь смысл. wharp работает с любым стандартным VLESS-, XRAY- или WireGuard-конфигом. Вставь ссылку или импортируй из буфера — и ты онлайн." },
      { q: "Где взять ключ конфигурации?", a: "У любого провайдера, который поддерживает XRAY-CORE или WireGuard. Или подними свой VPS за 10 минут — у нас есть гайд." },
      { q: "Вы что-нибудь логируете?", a: "Нет. Никаких логов трафика, подключений или аналитики посещений. Приложение шлёт только краш-репорты — и только если ты разрешишь." },
      { q: "Сколько это стоит?", a: "Само приложение бесплатное. Доступ к серверу зависит от провайдера твоего конфига — можно поднять свой за цену маленького VPS." },
    ],
  },
  cta: { tag: "/ один тап до свободы", titleA: "Готово, когда", titleB: "ты готов.", primary: "Скачать для iOS", secondary: "Получить ключ →" },
  footer: { rights: "© 2026 wharp. Все права защищены.", privacy: "Конфиденциальность", terms: "Условия", support: "Поддержка" },
  meta: { title: "wharp — Прокачай свою сеть. Современный VLESS-клиент.", description: "wharp — минималистичный VLESS-клиент на XRAY-CORE и WireGuard. Подключение в 1 тап, без логов, со своим сервером." },
};

const es: Dict = {
  nav: { why: "Ventajas", how: "Cómo funciona", faq: "FAQ", download: "Descargar" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Mejora tu",
    titleB: "red",
    sub: "Un cliente VLESS moderno. Conéctate a cualquier servidor en un toque: rápido, cifrado, sin registros, sin compromisos.",
    ctaPrimary: "Descargar para iOS",
    ctaSecondary: "Cómo funciona",
    version: "v2.4",
    stats: [
      { v: "20ms", l: "Latencia media" },
      { v: "1 toque", l: "Conexión" },
      { v: "0", l: "Registros" },
      { v: "40+", l: "Ubicaciones" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 toque", "Sin logs", "Cifrado", "Sin rastreo", "iOS nativo", "Servidor propio"],
  how: {
    tag: "/ cómo funciona",
    titleA: "El atajo",
    titleB: "a la libertad real",
    intro: "Dos pasos. Sin dramas de configuración. Sin cuentas, sin email, sin telemetría enviada de vuelta.",
    step: "Paso",
    steps: [
      { n: "01", title: "Consigue tu config", body: "Obtén un enlace VLESS, XRAY-CORE o WireGuard de cualquier proveedor — o monta tu propio servidor." },
      { n: "02", title: "Pega y conecta", body: "Abre wharp, pega el enlace o impórtalo del portapapeles. Un toque y estás cifrado." },
    ],
  },
  why: {
    tag: "/ por qué wharp",
    titleA: "Velocidad cifrada",
    titleB: "que se siente.",
    items: [
      { title: "Conexión en 1 toque", body: "Del teléfono bloqueado a totalmente cifrado en menos de un segundo. Sin menús." },
      { title: "XRAY-CORE + Reality", body: "Ofuscación moderna que sobrevive incluso a las redes más estrictas." },
      { title: "Velocidad WireGuard", body: "Construido sobre el protocolo VPN más rápido en producción hoy." },
      { title: "Cero registros", body: "No vemos lo que haces. Nada que guardar, nada que filtrar." },
      { title: "Tu propio servidor", body: "Compatible con cualquier config estándar. Tú mantienes el control." },
      { title: "iOS nativo", body: "Construido desde cero para Apple Silicon. Fluido a 120Hz." },
    ],
  },
  faq: {
    tag: "/ faq",
    titleA: "Preguntas,",
    titleB: "respondidas.",
    items: [
      { q: "¿Es realmente seguro?", a: "Sí. wharp usa estándares modernos de cifrado (XRAY-CORE Reality, WireGuard) y no almacena datos personales. Todo el tráfico va end-to-end y nunca toca nuestra infraestructura." },
      { q: "¿Puedo usar mi propio servidor?", a: "Por supuesto — ese es el punto. wharp funciona con cualquier config VLESS, XRAY o WireGuard estándar. Pega un enlace y estás online." },
      { q: "¿Dónde consigo una clave?", a: "Cualquier proveedor que soporte XRAY-CORE o WireGuard te dará una. O monta tu propio VPS en 10 minutos — tenemos guía." },
      { q: "¿Registráis algo?", a: "No. Sin registros de tráfico, sin registros de conexión, sin analítica de lo que visitas. La app envía reportes de fallos solo si lo permites." },
      { q: "¿Cuánto cuesta?", a: "La app wharp es gratis. El acceso al servidor depende de quien te dé el config — también puedes autohospedar por el precio de un VPS pequeño." },
    ],
  },
  cta: { tag: "/ un toque a la libertad", titleA: "Listo cuando", titleB: "tú lo estés.", primary: "Descargar para iOS", secondary: "Conseguir una clave →" },
  footer: { rights: "© 2026 wharp. Todos los derechos reservados.", privacy: "Privacidad", terms: "Términos", support: "Soporte" },
  meta: { title: "wharp — Mejora tu red. Cliente VLESS moderno.", description: "wharp es un cliente VLESS minimalista construido sobre XRAY-CORE y WireGuard. Conexión en un toque, sin registros, con tu propio servidor." },
};

const de: Dict = {
  nav: { why: "Warum wir", how: "So funktioniert's", faq: "FAQ", download: "Download" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Verbessere dein",
    titleB: "netzwerk",
    sub: "Ein moderner VLESS-Client. Verbinde dich mit einem Tipp zu jedem Server — schnell, verschlüsselt, ohne Logs, ohne Kompromisse.",
    ctaPrimary: "Für iOS laden",
    ctaSecondary: "So funktioniert's",
    version: "v2.4",
    stats: [
      { v: "20ms", l: "Ø Latenz" },
      { v: "1 Tipp", l: "Verbindung" },
      { v: "0", l: "Logs" },
      { v: "40+", l: "Standorte" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1-Tipp", "Keine Logs", "Verschlüsselt", "Kein Tracking", "Natives iOS", "Eigener Server"],
  how: {
    tag: "/ so funktioniert's",
    titleA: "Die Abkürzung",
    titleB: "zu echter Freiheit",
    intro: "Zwei Schritte. Kein Konfigurations-Drama. Keine Accounts, keine E-Mail, keine Telemetrie nach Hause.",
    step: "Schritt",
    steps: [
      { n: "01", title: "Hol dir deinen Config", body: "Schnapp dir einen VLESS-, XRAY-CORE- oder WireGuard-Link von einem Anbieter — oder hoste deinen eigenen Server." },
      { n: "02", title: "Einfügen & verbinden", body: "Öffne wharp, füge den Link ein oder importiere aus der Zwischenablage. Ein Tipp und du bist verschlüsselt." },
    ],
  },
  why: {
    tag: "/ warum wharp",
    titleA: "Verschlüsselte Geschwindigkeit",
    titleB: "die man fühlt.",
    items: [
      { title: "1-Tipp Verbindung", body: "Vom gesperrten Telefon zu voll verschlüsselt in unter einer Sekunde. Keine Menüs." },
      { title: "XRAY-CORE + Reality", body: "Moderne Verschleierung, die selbst strengste Netze überlebt." },
      { title: "WireGuard Speed", body: "Auf dem schnellsten VPN-Protokoll im Einsatz aufgebaut." },
      { title: "Null Logs", body: "Wir sehen nicht, was du tust. Nichts zu speichern, nichts zu leaken." },
      { title: "Eigener Server", body: "Kompatibel mit jedem Standard-Config. Du behältst die Kontrolle." },
      { title: "Natives iOS", body: "Von Grund auf für Apple Silicon gebaut. Flüssig bei 120Hz." },
    ],
  },
  faq: {
    tag: "/ faq",
    titleA: "Fragen,",
    titleB: "beantwortet.",
    items: [
      { q: "Ist es wirklich sicher?", a: "Ja. wharp nutzt moderne Verschlüsselungsstandards (XRAY-CORE Reality, WireGuard) und speichert null persönliche Daten. Aller Traffic läuft end-to-end und berührt unsere Infrastruktur nie." },
      { q: "Kann ich meinen eigenen Server nutzen?", a: "Natürlich — das ist der ganze Punkt. wharp arbeitet mit jedem Standard-VLESS-, XRAY- oder WireGuard-Config. Link einfügen oder aus der Zwischenablage importieren — fertig." },
      { q: "Woher bekomme ich einen Config-Schlüssel?", a: "Jeder Anbieter, der XRAY-CORE oder WireGuard unterstützt, gibt dir einen. Oder du startest deinen eigenen VPS in 10 Minuten — wir haben einen Guide." },
      { q: "Loggt ihr irgendwas?", a: "Nein. Keine Traffic-Logs, keine Verbindungs-Logs, keine Analytics zu deinen Besuchen. Die App schickt Crash-Reports nur, wenn du zustimmst." },
      { q: "Was kostet es?", a: "Die App wharp ist kostenlos. Der Serverzugang hängt davon ab, wer dir den Config gibt — du kannst auch selbst hosten zum Preis eines kleinen VPS." },
    ],
  },
  cta: { tag: "/ ein tipp zur freiheit", titleA: "Bereit, wenn", titleB: "du es bist.", primary: "Für iOS laden", secondary: "Config-Schlüssel holen →" },
  footer: { rights: "© 2026 wharp. Alle Rechte vorbehalten.", privacy: "Datenschutz", terms: "AGB", support: "Support" },
  meta: { title: "wharp — Verbessere dein Netzwerk. Moderner VLESS-Client.", description: "wharp ist ein minimalistischer VLESS-Client auf Basis von XRAY-CORE und WireGuard. 1-Tipp-Verbindung, keine Logs, eigener Server." },
};

export const DICTS: Record<Locale, Dict> = { en, ru, es, de };

export function resolveLocale(input: string | undefined): Locale {
  if (!input) return DEFAULT_LOCALE;
  return (LOCALES as readonly string[]).includes(input) ? (input as Locale) : DEFAULT_LOCALE;
}

export function localePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
}
