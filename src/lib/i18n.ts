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
    sub: "Современный ускоритель сети. Скачай, открой и включи. Без ключей, настроек и головной боли.",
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
      { n: "02", title: "Запускай ускоритель", body: "Открываешь приложение и жмёшь одну большую кнопку — всё работает сразу." },
    ],
  },
  why: {
    tag: "/ почему wharp", titleA: "Просто", titleB: "Быстро",
    items: [
      { title: "Технология VLESS", body: "Самый современный протокол 2026 года. Стабилен в любой сети и не подвержен замедлениям." },
      { title: "Никаких ключей", body: "Забудь про конфиги, VMess-ссылки и Telegram-боты с подписками. Открыл приложение — уже работает." },
      { title: "Бесплатный тест", body: "Тестовый доступ выдаётся прямо в приложении. Никаких карт, регистраций и обещаний." },
      { title: "Скорость без потерь", body: "YouTube в 4K, звонки без задержек, загрузки на полной скорости интернета. Как будто ничего и не запущено." },
      { title: "Работает везде", body: "Пока другие приложения теряют соединение — wharp на VLESS работает стабильно в любой сети." },
      { title: "Ноль логов", body: "Мы не знаем кто ты, что смотришь и куда ходишь. И знать не хотим — так безопаснее." },
    ],
  },
  faq: {
    tag: "/ вопросы", titleA: "Частые", titleB: "вопросы",
    items: [
      { q: "Соединение правда такое стабильное?", a: "Да. wharp построен на современном протоколе VLESS — он спроектирован для устойчивой и быстрой связи. Работает там, где обычные приложения теряют скорость." },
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
    sub: "A modern network accelerator. Download, open and turn it on. No keys, no settings, no headaches.",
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
      { n: "02", title: "Turn it on", body: "Open the app and tap one big button — everything works instantly." },
    ],
  },
  why: {
    tag: "/ why wharp", titleA: "Simple", titleB: "Fast",
    items: [
      { title: "VLESS technology", body: "The most modern protocol of 2026. Stable on any network, unaffected by throttling." },
      { title: "No keys", body: "Forget configs, VMess links and Telegram bots with subscriptions. Open the app — it just works." },
      { title: "Free trial", body: "Trial access is granted right inside the app. No cards, no signups, no promises." },
      { title: "No-loss speed", body: "YouTube in 4K, calls without lag, downloads at your full internet speed. As if nothing is running at all." },
      { title: "Works everywhere", body: "While other apps lose their connection — wharp on VLESS keeps working on any network." },
      { title: "Zero logs", body: "We don't know who you are, what you watch or where you go. And we don't want to — safer that way." },
    ],
  },
  faq: {
    tag: "/ questions", titleA: "Frequent", titleB: "questions",
    items: [
      { q: "Is the connection really that stable?", a: "Yes. wharp is built on the modern VLESS protocol — engineered for a stable, fast connection. It works where other apps lose their speed." },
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

const es: Dict = {
  nav: { why: "¿Por qué Wharp?", how: "Cómo funciona", faq: "Preguntas", download: "Descargar" },
  hero: {
    badge: "Top-10 apps en Rusia",
    titleA: "Internet", titleB: "Sin fronteras",
    sub: "Un acelerador de red moderno. Descarga, abre y enciende. Sin claves, sin ajustes, sin dolores de cabeza.",
    ctaPrimary: "Descargar para iOS", ctaSecondary: "Cómo funciona", version: "v2.4",
    stats: [
      { v: "5 seg", l: "De la instalación a la red" },
      { v: "<10ms", l: "Ping promedio" },
      { v: "4K", l: "Sin buffering" },
      { v: "50+", l: "Servidores en el mundo" },
    ],
  },
  marquee: ["VLESS", "Sin claves", "1 toque", "Prueba gratis", "Interfaz nativa", "Sin registros", "Cifrado", "Funciona en todo", "iOS · Android", "Velocidad 4K"],
  how: {
    tag: "/ cómo funciona", titleA: "Dos pasos", titleB: "Y estás en línea",
    intro: "Sin claves, sin configuraciones, sin complicaciones. Descarga la app — el resto ya lo hicimos por ti.",
    step: "Paso",
    steps: [
      { n: "01", title: "Descarga la app", body: "Abre App Store o Google Play e instala wharp en tu teléfono." },
      { n: "02", title: "Actívalo", body: "Abre la app y pulsa un gran botón — todo funciona al instante." },
    ],
  },
  why: {
    tag: "/ por qué wharp", titleA: "Simple", titleB: "Rápido",
    items: [
      { title: "Tecnología VLESS", body: "El protocolo más moderno de 2026. Estable en cualquier red, no se ve afectado por la limitación." },
      { title: "Sin claves", body: "Olvídate de configs, enlaces VMess y bots de Telegram con suscripciones. Abre la app — simplemente funciona." },
      { title: "Prueba gratis", body: "El acceso de prueba se da dentro de la app. Sin tarjetas, sin registros, sin promesas." },
      { title: "Velocidad sin pérdidas", body: "YouTube en 4K, llamadas sin retraso, descargas a tu máxima velocidad. Como si no hubiera nada de por medio." },
      { title: "Funciona en todos lados", body: "Mientras otras apps pierden la conexión — wharp con VLESS sigue funcionando en cualquier red." },
      { title: "Cero registros", body: "No sabemos quién eres, qué ves ni adónde vas. Y no queremos saberlo — así es más seguro." },
    ],
  },
  faq: {
    tag: "/ preguntas", titleA: "Preguntas", titleB: "frecuentes",
    items: [
      { q: "¿La conexión es realmente tan estable?", a: "Sí. wharp está construido sobre el moderno protocolo VLESS — diseñado para una conexión estable y rápida. Funciona donde otras apps pierden velocidad." },
      { q: "¿Necesito ingresar alguna clave o config?", a: "No. Ese es el sentido de wharp — descargas la app, la abres y obtienes una prueba funcional al instante. Sin claves, sin enlaces, sin manuales de 10 páginas." },
      { q: "¿Cómo obtengo acceso de prueba?", a: "Solo abre la app después de instalarla. La prueba se otorga automáticamente — sin registro, sin tarjeta, sin email. Solo úsala." },
      { q: "¿Qué tal la velocidad?", a: "Toda la velocidad de tu internet. YouTube en 4K, videollamadas sin lag, descargas en un solo hilo. VLESS apenas afecta tu rendimiento." },
      { q: "¿Guardan registros?", a: "No. No registramos lo que haces, adónde vas ni cuánto tráfico usas. Nada que guardar — nada que filtrar." },
      { q: "¿Cuánto cuesta?", a: "El acceso de prueba es gratis, dentro de la app. Después — céntimos al mes, sin suscripciones falsas ni cargos ocultos." },
    ],
  },
  cta: { tag: "/ internet en 3 segundos", titleA: "Descarga", titleB: "Disfruta", primary: "Descargar para iOS", secondary: "Descargar para Android" },
  trial: { tag: "/ prueba gratis", titleA: "Acceso de prueba", titleB: "totalmente gratis", body: "Descarga ahora mismo — y en un minuto estarás conectado. Sin tarjeta, sin registro, sin suscripciones.", ctaPrimary: "Descargar" },
  servers: { tag: "/ elección de servidor", titleA: "Servidores", titleB: "en todo el mundo", body: "Cambia entre los países que necesites con un toque o elige la ubicación con menor ping — wharp ordena los servidores por velocidad de respuesta automáticamente." },
  footer: { rights: "© 2026 wharp. Todos los derechos reservados.", privacy: "Privacidad", terms: "Términos", support: "Soporte" },
  meta: { title: "wharp — app VLESS. Internet sin fronteras en 3 segundos.", description: "Instala wharp, pulsa un botón y recupera todo el internet. Tecnología VLESS, prueba gratis, sin claves ni ajustes." },
};

const de: Dict = {
  nav: { why: "Warum Wharp?", how: "So funktioniert's", faq: "Fragen", download: "Herunterladen" },
  hero: {
    badge: "Top-10 Apps in Russland",
    titleA: "Internet", titleB: "Ohne Grenzen",
    sub: "Ein moderner Netzwerk-Beschleuniger. Herunterladen, öffnen und einschalten. Keine Schlüssel, keine Einstellungen, keine Kopfschmerzen.",
    ctaPrimary: "Für iOS herunterladen", ctaSecondary: "So funktioniert's", version: "v2.4",
    stats: [
      { v: "5 Sek", l: "Von Installation bis online" },
      { v: "<10ms", l: "Durchschnittlicher Ping" },
      { v: "4K", l: "Kein Buffering" },
      { v: "50+", l: "Server weltweit" },
    ],
  },
  marquee: ["VLESS", "Keine Schlüssel", "1 Tipp", "Kostenlose Testversion", "Native Oberfläche", "Keine Logs", "Verschlüsselung", "Überall funktional", "iOS · Android", "4K-Geschwindigkeit"],
  how: {
    tag: "/ so funktioniert's", titleA: "Zwei Schritte", titleB: "Und du bist online",
    intro: "Keine Schlüssel, keine Konfigs, kein Drumherum. Lade die App — den Rest haben wir für dich erledigt.",
    step: "Schritt",
    steps: [
      { n: "01", title: "App herunterladen", body: "Öffne den App Store oder Google Play und installiere wharp auf deinem Telefon." },
      { n: "02", title: "Einschalten", body: "Öffne die App und tippe auf einen großen Button — alles funktioniert sofort." },
    ],
  },
  why: {
    tag: "/ warum wharp", titleA: "Einfach", titleB: "Schnell",
    items: [
      { title: "VLESS-Technologie", body: "Das modernste Protokoll von 2026. Stabil in jedem Netzwerk, unbeeinflusst von Drosselung." },
      { title: "Keine Schlüssel", body: "Vergiss Konfigs, VMess-Links und Telegram-Bots mit Abos. App öffnen — funktioniert einfach." },
      { title: "Kostenlose Testversion", body: "Der Testzugang wird direkt in der App gewährt. Keine Karten, keine Anmeldungen, keine Versprechen." },
      { title: "Volle Geschwindigkeit", body: "YouTube in 4K, Anrufe ohne Verzögerung, Downloads mit voller Geschwindigkeit. Als wäre gar nichts dazwischen." },
      { title: "Funktioniert überall", body: "Während andere Apps die Verbindung verlieren — wharp auf VLESS läuft in jedem Netz weiter." },
      { title: "Null Logs", body: "Wir wissen nicht, wer du bist, was du ansiehst oder wohin du gehst. Und wollen es auch nicht — sicherer so." },
    ],
  },
  faq: {
    tag: "/ fragen", titleA: "Häufige", titleB: "Fragen",
    items: [
      { q: "Ist die Verbindung wirklich so stabil?", a: "Ja. wharp basiert auf dem modernen VLESS-Protokoll — entwickelt für eine stabile, schnelle Verbindung. Funktioniert, wo andere Apps an Geschwindigkeit verlieren." },
      { q: "Muss ich einen Schlüssel oder eine Konfig eingeben?", a: "Nein. Genau das ist der Sinn von wharp — App herunterladen, öffnen und sofort einen funktionierenden Test bekommen. Keine Schlüssel, Links oder 10-seitige Anleitungen." },
      { q: "Wie bekomme ich Testzugang?", a: "Öffne einfach die App nach der Installation. Der Test wird automatisch gewährt — ohne Anmeldung, ohne Karte, ohne E-Mail. Einfach nutzen." },
      { q: "Wie ist die Geschwindigkeit?", a: "Volle Geschwindigkeit deines Internets. YouTube in 4K, Videoanrufe ohne Lag, Single-Stream-Downloads. VLESS beeinträchtigt deinen Durchsatz kaum." },
      { q: "Speichert ihr Logs?", a: "Nein. Wir zeichnen nicht auf, was du tust, wohin du gehst oder wie viel Traffic du nutzt. Nichts zu speichern — nichts zu leaken." },
      { q: "Was kostet es?", a: "Testzugang ist kostenlos, direkt in der App. Danach — Cent pro Monat, ohne Fake-Abos oder versteckte Gebühren." },
    ],
  },
  cta: { tag: "/ internet in 3 sekunden", titleA: "Herunterladen", titleB: "Genießen", primary: "Für iOS herunterladen", secondary: "Für Android herunterladen" },
  trial: { tag: "/ kostenlose testversion", titleA: "Völlig kostenloser", titleB: "Testzugang", body: "Lade jetzt herunter — und in einer Minute bist du verbunden. Ohne Karte, ohne Anmeldung, ohne Abos.", ctaPrimary: "Herunterladen" },
  servers: { tag: "/ serverauswahl", titleA: "Server", titleB: "weltweit", body: "Wechsle zwischen den Ländern, die du brauchst, mit einem Tipp oder wähle den Standort mit dem niedrigsten Ping — wharp sortiert die Server automatisch nach Antwortgeschwindigkeit." },
  footer: { rights: "© 2026 wharp. Alle Rechte vorbehalten.", privacy: "Datenschutz", terms: "AGB", support: "Support" },
  meta: { title: "wharp — VLESS-App. Grenzenloses Internet in 3 Sekunden.", description: "Installiere wharp, tippe einen Button und hol dir das ganze Internet zurück. VLESS-Technologie, kostenlose Testversion, keine Schlüssel oder Einstellungen." },
};

const fr: Dict = {
  nav: { why: "Pourquoi Wharp ?", how: "Comment ça marche", faq: "Questions", download: "Télécharger" },
  hero: {
    badge: "Top-10 des apps en Russie",
    titleA: "Internet", titleB: "Sans frontières",
    sub: "Un accélérateur réseau moderne. Téléchargez, ouvrez et activez. Sans clés, sans réglages, sans tracas.",
    ctaPrimary: "Télécharger pour iOS", ctaSecondary: "Comment ça marche", version: "v2.4",
    stats: [
      { v: "5 sec", l: "De l'installation à la connexion" },
      { v: "<10ms", l: "Ping moyen" },
      { v: "4K", l: "Sans buffering" },
      { v: "50+", l: "Serveurs dans le monde" },
    ],
  },
  marquee: ["VLESS", "Sans clés", "1 tap", "Essai gratuit", "Interface native", "Sans logs", "Chiffrement", "Fonctionne partout", "iOS · Android", "Vitesse 4K"],
  how: {
    tag: "/ comment ça marche", titleA: "Deux étapes", titleB: "Et vous êtes en ligne",
    intro: "Pas de clés, pas de configs, pas de prise de tête. Téléchargez l'app — on a fait le reste pour vous.",
    step: "Étape",
    steps: [
      { n: "01", title: "Téléchargez l'app", body: "Ouvrez l'App Store ou Google Play et installez wharp sur votre téléphone." },
      { n: "02", title: "Activez-le", body: "Ouvrez l'app et appuyez sur un grand bouton — tout fonctionne immédiatement." },
    ],
  },
  why: {
    tag: "/ pourquoi wharp", titleA: "Simple", titleB: "Rapide",
    items: [
      { title: "Technologie VLESS", body: "Le protocole le plus moderne de 2026. Stable sur n'importe quel réseau, insensible au throttling." },
      { title: "Sans clés", body: "Oubliez les configs, les liens VMess et les bots Telegram avec abonnements. Ouvrez l'app — ça marche, c'est tout." },
      { title: "Essai gratuit", body: "L'accès d'essai est accordé directement dans l'app. Pas de carte, pas d'inscription, pas de promesses." },
      { title: "Vitesse sans perte", body: "YouTube en 4K, appels sans lag, téléchargements à pleine vitesse. Comme s'il n'y avait rien entre les deux." },
      { title: "Marche partout", body: "Pendant que les autres apps perdent la connexion — wharp en VLESS continue de fonctionner sur n'importe quel réseau." },
      { title: "Zéro log", body: "On ne sait pas qui vous êtes, ce que vous regardez ni où vous allez. Et on ne veut pas savoir — plus sûr comme ça." },
    ],
  },
  faq: {
    tag: "/ questions", titleA: "Questions", titleB: "fréquentes",
    items: [
      { q: "La connexion est vraiment aussi stable ?", a: "Oui. wharp est construit sur le protocole moderne VLESS — pensé pour une connexion stable et rapide. Ça marche là où les autres apps perdent en vitesse." },
      { q: "Faut-il entrer une clé ou une config ?", a: "Non. C'est tout l'intérêt de wharp — vous téléchargez l'app, vous l'ouvrez et vous obtenez un essai fonctionnel instantanément. Pas de clés, pas de liens, pas de manuels de 10 pages." },
      { q: "Comment obtenir l'accès d'essai ?", a: "Ouvrez simplement l'app après l'installation. L'essai est accordé automatiquement — sans inscription, sans carte, sans email. Utilisez-le, c'est tout." },
      { q: "Et la vitesse ?", a: "Toute la vitesse de votre internet. YouTube en 4K, appels vidéo sans lag, téléchargements en un seul flux. VLESS n'impacte presque pas votre débit." },
      { q: "Conservez-vous des logs ?", a: "Non. On n'enregistre pas ce que vous faites, où vous allez ni combien de trafic vous utilisez. Rien à stocker — rien à fuiter." },
      { q: "Combien ça coûte ?", a: "L'accès d'essai est gratuit, directement dans l'app. Ensuite — quelques centimes par mois, sans faux abonnements ni frais cachés." },
    ],
  },
  cta: { tag: "/ internet en 3 secondes", titleA: "Téléchargez", titleB: "Profitez", primary: "Télécharger pour iOS", secondary: "Télécharger pour Android" },
  trial: { tag: "/ essai gratuit", titleA: "Accès d'essai", titleB: "totalement gratuit", body: "Téléchargez maintenant — et dans une minute vous serez connecté. Sans carte, sans inscription, sans abonnement.", ctaPrimary: "Télécharger" },
  servers: { tag: "/ choix du serveur", titleA: "Serveurs", titleB: "dans le monde entier", body: "Changez entre les pays dont vous avez besoin d'un tap ou choisissez l'emplacement avec le ping le plus bas — wharp trie les serveurs par vitesse de réponse automatiquement." },
  footer: { rights: "© 2026 wharp. Tous droits réservés.", privacy: "Confidentialité", terms: "Conditions", support: "Support" },
  meta: { title: "wharp — app VLESS. Internet sans frontières en 3 secondes.", description: "Installez wharp, appuyez sur un bouton et récupérez tout internet. Technologie VLESS, essai gratuit, sans clés ni réglages." },
};

const pt: Dict = {
  nav: { why: "Por que Wharp?", how: "Como funciona", faq: "Perguntas", download: "Baixar" },
  hero: {
    badge: "Top-10 apps na Rússia",
    titleA: "Internet", titleB: "Sem fronteiras",
    sub: "Um acelerador de rede moderno. Baixe, abra e ligue. Sem chaves, sem configurações, sem dor de cabeça.",
    ctaPrimary: "Baixar para iOS", ctaSecondary: "Como funciona", version: "v2.4",
    stats: [
      { v: "5 seg", l: "Da instalação à conexão" },
      { v: "<10ms", l: "Ping médio" },
      { v: "4K", l: "Sem buffering" },
      { v: "50+", l: "Servidores no mundo" },
    ],
  },
  marquee: ["VLESS", "Sem chaves", "1 toque", "Teste grátis", "Interface nativa", "Sem logs", "Criptografia", "Funciona em tudo", "iOS · Android", "Velocidade 4K"],
  how: {
    tag: "/ como funciona", titleA: "Dois passos", titleB: "E você está online",
    intro: "Sem chaves, sem configs, sem complicação. Baixe o app — o resto já fizemos por você.",
    step: "Passo",
    steps: [
      { n: "01", title: "Baixe o app", body: "Abra a App Store ou Google Play e instale o wharp no seu celular." },
      { n: "02", title: "Ligue-o", body: "Abra o app e toque em um grande botão — tudo funciona instantaneamente." },
    ],
  },
  why: {
    tag: "/ por que wharp", titleA: "Simples", titleB: "Rápido",
    items: [
      { title: "Tecnologia VLESS", body: "O protocolo mais moderno de 2026. Estável em qualquer rede, sem ser afetado por throttling." },
      { title: "Sem chaves", body: "Esqueça configs, links VMess e bots de Telegram com assinaturas. Abra o app — simplesmente funciona." },
      { title: "Teste grátis", body: "O acesso de teste é concedido dentro do app. Sem cartões, sem cadastros, sem promessas." },
      { title: "Velocidade sem perdas", body: "YouTube em 4K, chamadas sem lag, downloads na velocidade total da sua internet. Como se não houvesse nada no meio." },
      { title: "Funciona em todo lugar", body: "Enquanto outros apps perdem a conexão — wharp com VLESS continua funcionando em qualquer rede." },
      { title: "Zero logs", body: "Não sabemos quem você é, o que assiste ou aonde vai. E não queremos saber — mais seguro assim." },
    ],
  },
  faq: {
    tag: "/ perguntas", titleA: "Perguntas", titleB: "frequentes",
    items: [
      { q: "A conexão é mesmo tão estável?", a: "Sim. wharp é construído no moderno protocolo VLESS — projetado para uma conexão estável e rápida. Funciona onde outros apps perdem velocidade." },
      { q: "Preciso inserir alguma chave ou config?", a: "Não. Esse é o sentido do wharp — você baixa o app, abre e obtém um teste funcionando instantaneamente. Sem chaves, sem links, sem manuais de 10 páginas." },
      { q: "Como obter acesso de teste?", a: "Apenas abra o app após instalar. O teste é concedido automaticamente — sem cadastro, sem cartão, sem email. Apenas use." },
      { q: "E a velocidade?", a: "Velocidade total da sua internet. YouTube em 4K, videochamadas sem lag, downloads em fluxo único. VLESS quase não afeta sua banda." },
      { q: "Vocês guardam logs?", a: "Não. Não registramos o que você faz, aonde vai ou quanto tráfego usa. Nada para guardar — nada para vazar." },
      { q: "Quanto custa?", a: "Acesso de teste é grátis, dentro do app. Depois — centavos por mês, sem assinaturas falsas ou cobranças ocultas." },
    ],
  },
  cta: { tag: "/ internet em 3 segundos", titleA: "Baixe", titleB: "Aproveite", primary: "Baixar para iOS", secondary: "Baixar para Android" },
  trial: { tag: "/ teste grátis", titleA: "Acesso de teste", titleB: "totalmente grátis", body: "Baixe agora mesmo — e em um minuto estará conectado. Sem cartão, sem cadastro, sem assinaturas.", ctaPrimary: "Baixar" },
  servers: { tag: "/ escolha de servidor", titleA: "Servidores", titleB: "pelo mundo", body: "Alterne entre os países que precisa em um toque ou escolha a localização com menor ping — wharp ordena os servidores por velocidade de resposta automaticamente." },
  footer: { rights: "© 2026 wharp. Todos os direitos reservados.", privacy: "Privacidade", terms: "Termos", support: "Suporte" },
  meta: { title: "wharp — app VLESS. Internet sem fronteiras em 3 segundos.", description: "Instale o wharp, toque em um botão e recupere toda a internet. Tecnologia VLESS, teste grátis, sem chaves ou configurações." },
};

const zh: Dict = {
  nav: { why: "为什么选 Wharp？", how: "工作原理", faq: "常见问题", download: "下载" },
  hero: {
    badge: "俄罗斯应用前 10",
    titleA: "互联网", titleB: "无边界",
    sub: "现代网络加速器。下载、打开、开启。无密钥、无设置、无烦恼。",
    ctaPrimary: "下载 iOS 版", ctaSecondary: "工作原理", version: "v2.4",
    stats: [
      { v: "5 秒", l: "从安装到上网" },
      { v: "<10 毫秒", l: "平均延迟" },
      { v: "4K", l: "无缓冲" },
      { v: "50+", l: "全球服务器" },
    ],
  },
  marquee: ["VLESS", "无密钥", "一键", "免费试用", "原生界面", "无日志", "加密", "处处可用", "iOS · Android", "4K 速度"],
  how: {
    tag: "/ 工作原理", titleA: "两步", titleB: "你就在线",
    intro: "无密钥、无配置、无折腾。下载应用 — 其余的我们都为你做好了。",
    step: "步骤",
    steps: [
      { n: "01", title: "下载应用", body: "打开 App Store 或 Google Play，将 wharp 安装到手机上。" },
      { n: "02", title: "开启", body: "打开应用，点一个大按钮 — 一切立刻生效。" },
    ],
  },
  why: {
    tag: "/ 为什么选 wharp", titleA: "简单", titleB: "快速",
    items: [
      { title: "VLESS 技术", body: "2026 年最现代的协议。在任何网络中都稳定，不受限速影响。" },
      { title: "无密钥", body: "忘掉配置、VMess 链接和带订阅的 Telegram 机器人。打开应用 — 它就能用。" },
      { title: "免费试用", body: "试用直接在应用内授予。无卡、无注册、无承诺。" },
      { title: "无损速度", body: "YouTube 4K、通话无延迟、以网速满速下载。仿佛中间什么都没有。" },
      { title: "处处可用", body: "当其他应用掉线时 — 基于 VLESS 的 wharp 在任何网络都能稳定工作。" },
      { title: "零日志", body: "我们不知道你是谁、看什么、去哪里。我们也不想知道 — 这样更安全。" },
    ],
  },
  faq: {
    tag: "/ 常见问题", titleA: "常见", titleB: "问题",
    items: [
      { q: "连接真的那么稳定吗？", a: "是的。wharp 基于现代 VLESS 协议 — 专为稳定、快速的连接而设计。它能在其他应用变慢的地方继续工作。" },
      { q: "需要输入密钥或配置吗？", a: "不需要。这就是 wharp 的意义 — 下载应用、打开它，立刻获得可用的试用。无密钥、无链接、无 10 页手册。" },
      { q: "如何获得试用？", a: "安装后直接打开应用。试用自动授予 — 无注册、无卡、无邮箱。直接使用。" },
      { q: "速度如何？", a: "你网络的全部速度。YouTube 4K、视频通话无延迟、单线程下载。VLESS 几乎不影响你的吞吐。" },
      { q: "你们存日志吗？", a: "不。我们不记录你做什么、去哪里或用了多少流量。无需存储 — 无可泄漏。" },
      { q: "多少钱？", a: "试用在应用内免费。之后 — 每月几分钱，无虚假订阅或隐藏收费。" },
    ],
  },
  cta: { tag: "/ 3 秒上网", titleA: "下载", titleB: "享用", primary: "下载 iOS 版", secondary: "下载 Android 版" },
  trial: { tag: "/ 免费试用", titleA: "完全免费的", titleB: "试用访问", body: "现在就下载 — 一分钟内你就会连上。无卡、无注册、无订阅。", ctaPrimary: "下载" },
  servers: { tag: "/ 服务器选择", titleA: "服务器", titleB: "遍布全球", body: "一键在所需国家之间切换，或选择延迟最低的位置 — wharp 自动按响应速度排序服务器。" },
  footer: { rights: "© 2026 wharp. 保留所有权利。", privacy: "隐私", terms: "条款", support: "支持" },
  meta: { title: "wharp — VLESS 应用。3 秒无边界互联网。", description: "安装 wharp，点一个按钮，找回整个互联网。VLESS 技术，免费试用，无密钥或设置。" },
};

const ja: Dict = {
  nav: { why: "なぜ Wharp？", how: "仕組み", faq: "よくある質問", download: "ダウンロード" },
  hero: {
    badge: "ロシアのアプリ トップ10",
    titleA: "インターネット", titleB: "国境なし",
    sub: "モダンなネットワーク・アクセラレーター。ダウンロードして開いてオンにするだけ。鍵も設定も頭痛もなし。",
    ctaPrimary: "iOS 版をダウンロード", ctaSecondary: "仕組み", version: "v2.4",
    stats: [
      { v: "5 秒", l: "インストールから接続まで" },
      { v: "<10ms", l: "平均 ping" },
      { v: "4K", l: "バッファリングなし" },
      { v: "50+", l: "世界中のサーバー" },
    ],
  },
  marquee: ["VLESS", "鍵なし", "1 タップ", "無料試用", "ネイティブ UI", "ログなし", "暗号化", "どこでも動く", "iOS · Android", "4K 速度"],
  how: {
    tag: "/ 仕組み", titleA: "2 ステップ", titleB: "それでオンライン",
    intro: "鍵もコンフィグも面倒もなし。アプリをダウンロード — 残りはすべて済ませてあります。",
    step: "ステップ",
    steps: [
      { n: "01", title: "アプリをダウンロード", body: "App Store または Google Play を開き、wharp をスマホにインストール。" },
      { n: "02", title: "オンにする", body: "アプリを開いて大きなボタンを 1 つタップ — すべて即座に動作。" },
    ],
  },
  why: {
    tag: "/ なぜ wharp", titleA: "シンプル", titleB: "高速",
    items: [
      { title: "VLESS 技術", body: "2026 年最新のプロトコル。どんなネットワークでも安定し、スロットリングの影響を受けません。" },
      { title: "鍵なし", body: "コンフィグや VMess リンク、サブスク付き Telegram ボットは忘れて。アプリを開く — それだけで動く。" },
      { title: "無料試用", body: "試用アクセスはアプリ内で直接付与。カードも登録も約束も不要。" },
      { title: "無損失の速度", body: "YouTube 4K、遅延のない通話、フルスピードのダウンロード。まるで間に何もないかのよう。" },
      { title: "どこでも動作", body: "他のアプリが接続を失う中 — VLESS 上の wharp はどんなネットでも安定して動き続けます。" },
      { title: "ログゼロ", body: "あなたが誰で何を見てどこへ行くか、私たちは知りません。知りたくもありません — その方が安全です。" },
    ],
  },
  faq: {
    tag: "/ よくある質問", titleA: "よくある", titleB: "質問",
    items: [
      { q: "接続は本当にそれほど安定していますか？", a: "はい。wharp はモダンな VLESS プロトコルで構築されています — 安定して高速な接続のために設計されました。他のアプリが速度を落とす場所でも動作します。" },
      { q: "鍵やコンフィグを入力する必要は？", a: "いいえ。それが wharp のポイントです — アプリをダウンロードして開けば、すぐに使える試用が得られます。鍵もリンクも 10 ページのマニュアルも不要。" },
      { q: "試用アクセスはどう得る？", a: "インストール後にアプリを開くだけ。試用は自動で付与 — 登録もカードもメールも不要。ただ使うだけ。" },
      { q: "速度は？", a: "あなたのインターネットのフルスピード。YouTube 4K、遅延のないビデオ通話、シングルストリームのダウンロード。VLESS はスループットにほぼ影響しません。" },
      { q: "ログは保存する？", a: "いいえ。何をしているか、どこへ行くか、どれだけ通信したかを記録しません。保存するものなし — 漏れるものなし。" },
      { q: "いくら？", a: "試用はアプリ内で無料。その後 — 月数十円、偽サブスクや隠れた請求なし。" },
    ],
  },
  cta: { tag: "/ 3 秒でインターネット", titleA: "ダウンロード", titleB: "楽しむ", primary: "iOS 版をダウンロード", secondary: "Android 版をダウンロード" },
  trial: { tag: "/ 無料試用", titleA: "完全無料の", titleB: "試用アクセス", body: "今すぐダウンロード — 1 分で接続完了。カード、登録、サブスクなし。", ctaPrimary: "ダウンロード" },
  servers: { tag: "/ サーバー選択", titleA: "サーバー", titleB: "世界中", body: "必要な国を 1 タップで切り替え、または ping が最も低いロケーションを選択 — wharp は応答速度で自動的にサーバーを並び替えます。" },
  footer: { rights: "© 2026 wharp. All rights reserved.", privacy: "プライバシー", terms: "利用規約", support: "サポート" },
  meta: { title: "wharp — VLESS アプリ。3 秒で国境のないインターネット。", description: "wharp をインストールし、ボタンを 1 つタップして、インターネット全体を取り戻そう。VLESS 技術、無料試用、鍵や設定なし。" },
};

const ko: Dict = {
  nav: { why: "왜 Wharp인가요?", how: "작동 방식", faq: "질문", download: "다운로드" },
  hero: {
    badge: "러시아 앱 톱 10",
    titleA: "인터넷", titleB: "국경 없이",
    sub: "현대적인 네트워크 가속기. 다운로드하고 열어서 켜기만 하면 됩니다. 키도, 설정도, 두통도 없습니다.",
    ctaPrimary: "iOS용 다운로드", ctaSecondary: "작동 방식", version: "v2.4",
    stats: [
      { v: "5초", l: "설치부터 접속까지" },
      { v: "<10ms", l: "평균 핑" },
      { v: "4K", l: "버퍼링 없음" },
      { v: "50+", l: "전 세계 서버" },
    ],
  },
  marquee: ["VLESS", "키 없음", "1탭", "무료 체험", "네이티브 UI", "로그 없음", "암호화", "어디서나 작동", "iOS · Android", "4K 속도"],
  how: {
    tag: "/ 작동 방식", titleA: "두 단계", titleB: "그리고 접속 완료",
    intro: "키도, 설정도, 번거로움도 없습니다. 앱을 다운로드하세요 — 나머지는 우리가 다 해놨습니다.",
    step: "단계",
    steps: [
      { n: "01", title: "앱 다운로드", body: "App Store 또는 Google Play를 열어 폰에 wharp를 설치하세요." },
      { n: "02", title: "켜기", body: "앱을 열고 큰 버튼을 한 번 탭하세요 — 모든 게 즉시 작동합니다." },
    ],
  },
  why: {
    tag: "/ 왜 wharp인가", titleA: "간단", titleB: "빠름",
    items: [
      { title: "VLESS 기술", body: "2026년 가장 현대적인 프로토콜. 어떤 네트워크에서도 안정적이며, 속도 제한의 영향을 받지 않습니다." },
      { title: "키 없음", body: "설정, VMess 링크, 구독형 텔레그램 봇은 잊으세요. 앱을 열면 — 그냥 작동합니다." },
      { title: "무료 체험", body: "체험 접속은 앱 안에서 바로 부여됩니다. 카드, 가입, 약속 없음." },
      { title: "손실 없는 속도", body: "4K YouTube, 지연 없는 통화, 전속 다운로드. 중간에 아무것도 없는 것 같습니다." },
      { title: "어디서나 작동", body: "다른 앱들이 연결을 잃는 동안 — VLESS 기반의 wharp는 어떤 네트워크에서도 안정적으로 작동합니다." },
      { title: "제로 로그", body: "당신이 누구인지, 무엇을 보는지, 어디로 가는지 모릅니다. 알고 싶지도 않습니다 — 그게 더 안전합니다." },
    ],
  },
  faq: {
    tag: "/ 질문", titleA: "자주 묻는", titleB: "질문",
    items: [
      { q: "연결이 정말 그렇게 안정적인가요?", a: "네. wharp는 현대적인 VLESS 프로토콜로 만들어졌습니다 — 안정적이고 빠른 연결을 위해 설계되었습니다. 다른 앱들이 속도를 잃는 곳에서도 작동합니다." },
      { q: "키나 설정을 입력해야 하나요?", a: "아니요. 그것이 wharp의 핵심입니다 — 앱을 다운로드해서 열면 즉시 작동하는 체험을 얻습니다. 키, 링크, 10페이지 매뉴얼 없음." },
      { q: "체험 접속은 어떻게 얻나요?", a: "설치 후 앱을 열기만 하세요. 체험은 자동으로 부여됩니다 — 가입, 카드, 이메일 없음. 그냥 사용하세요." },
      { q: "속도는요?", a: "당신 인터넷의 전속. 4K YouTube, 지연 없는 영상통화, 단일 스트림 다운로드. VLESS는 처리량에 거의 영향을 주지 않습니다." },
      { q: "로그를 저장하나요?", a: "아니요. 무엇을 하는지, 어디로 가는지, 트래픽을 얼마나 쓰는지 기록하지 않습니다. 저장할 것도 — 유출될 것도 없습니다." },
      { q: "비용은요?", a: "체험은 앱 안에서 무료입니다. 그 이후엔 — 월 푼돈, 가짜 구독이나 숨겨진 요금 없음." },
    ],
  },
  cta: { tag: "/ 3초 만에 인터넷", titleA: "다운로드", titleB: "즐기기", primary: "iOS용 다운로드", secondary: "Android용 다운로드" },
  trial: { tag: "/ 무료 체험", titleA: "완전 무료", titleB: "체험 접속", body: "지금 바로 다운로드하세요 — 1분이면 연결됩니다. 카드, 가입, 구독 없음.", ctaPrimary: "다운로드" },
  servers: { tag: "/ 서버 선택", titleA: "서버", titleB: "전 세계에", body: "원하는 국가를 한 번에 전환하거나 핑이 가장 낮은 위치를 선택하세요 — wharp가 응답 속도로 서버를 자동 정렬합니다." },
  footer: { rights: "© 2026 wharp. All rights reserved.", privacy: "개인정보", terms: "약관", support: "지원" },
  meta: { title: "wharp — VLESS 앱. 3초 만에 국경 없는 인터넷.", description: "wharp를 설치하고 버튼 하나만 탭하면 인터넷 전체를 되찾습니다. VLESS 기술, 무료 체험, 키나 설정 없음." },
};

const hi: Dict = {
  nav: { why: "Wharp क्यों?", how: "यह कैसे काम करता है", faq: "प्रश्न", download: "डाउनलोड" },
  hero: {
    badge: "रूस के टॉप-10 ऐप्स में",
    titleA: "इंटरनेट", titleB: "बिना सीमाओं के",
    sub: "एक आधुनिक नेटवर्क एक्सेलरेटर। डाउनलोड करें, खोलें और चालू करें। कोई कुंजी, कोई सेटिंग्स, कोई परेशानी नहीं।",
    ctaPrimary: "iOS के लिए डाउनलोड करें", ctaSecondary: "यह कैसे काम करता है", version: "v2.4",
    stats: [
      { v: "5 सेकंड", l: "इंस्टॉल से ऑनलाइन तक" },
      { v: "<10ms", l: "औसत पिंग" },
      { v: "4K", l: "बिना बफरिंग" },
      { v: "50+", l: "दुनिया भर में सर्वर" },
    ],
  },
  marquee: ["VLESS", "कोई कुंजी नहीं", "1 टैप", "मुफ्त ट्रायल", "नेटिव इंटरफ़ेस", "कोई लॉग नहीं", "एन्क्रिप्शन", "हर जगह काम करता है", "iOS · Android", "4K स्पीड"],
  how: {
    tag: "/ यह कैसे काम करता है", titleA: "दो चरण", titleB: "और आप ऑनलाइन हैं",
    intro: "कोई कुंजी नहीं, कोई कॉन्फ़िग नहीं, कोई झंझट नहीं। ऐप डाउनलोड करें — बाकी सब हमने आपके लिए कर दिया है।",
    step: "चरण",
    steps: [
      { n: "01", title: "ऐप डाउनलोड करें", body: "App Store या Google Play खोलें और अपने फ़ोन पर wharp इंस्टॉल करें।" },
      { n: "02", title: "इसे चालू करें", body: "ऐप खोलें और एक बड़ा बटन दबाएं — सब कुछ तुरंत काम करता है।" },
    ],
  },
  why: {
    tag: "/ wharp क्यों", titleA: "सरल", titleB: "तेज़",
    items: [
      { title: "VLESS तकनीक", body: "2026 का सबसे आधुनिक प्रोटोकॉल। किसी भी नेटवर्क पर स्थिर, थ्रॉटलिंग से अप्रभावित।" },
      { title: "कोई कुंजी नहीं", body: "कॉन्फ़िग, VMess लिंक और सब्सक्रिप्शन वाले टेलीग्राम बॉट्स भूल जाइए। ऐप खोलें — यह बस काम करता है।" },
      { title: "मुफ्त ट्रायल", body: "ट्रायल एक्सेस सीधे ऐप के अंदर दिया जाता है। कोई कार्ड नहीं, कोई साइनअप नहीं, कोई वादे नहीं।" },
      { title: "बिना नुकसान की स्पीड", body: "4K में YouTube, बिना लैग के कॉल, अपने पूरे इंटरनेट की स्पीड पर डाउनलोड। जैसे बीच में कुछ हो ही न।" },
      { title: "हर जगह काम करता है", body: "जब अन्य ऐप्स कनेक्शन खो देते हैं — VLESS पर wharp किसी भी नेटवर्क पर स्थिर रूप से काम करता रहता है।" },
      { title: "शून्य लॉग", body: "हम नहीं जानते आप कौन हैं, क्या देखते हैं या कहाँ जाते हैं। और जानना नहीं चाहते — इसी में सुरक्षा है।" },
    ],
  },
  faq: {
    tag: "/ प्रश्न", titleA: "अक्सर पूछे जाने वाले", titleB: "प्रश्न",
    items: [
      { q: "क्या कनेक्शन वाकई इतना स्थिर है?", a: "हाँ। wharp आधुनिक VLESS प्रोटोकॉल पर बना है — स्थिर और तेज़ कनेक्शन के लिए डिज़ाइन किया गया। यह वहाँ काम करता है जहाँ अन्य ऐप्स अपनी गति खो देते हैं।" },
      { q: "क्या मुझे कोई कुंजी या कॉन्फ़िग दर्ज करनी होगी?", a: "नहीं। यही तो wharp का मतलब है — ऐप डाउनलोड करें, खोलें और तुरंत काम करने वाला ट्रायल पाएं। कोई कुंजी नहीं, लिंक नहीं, 10 पेज की मैनुअल नहीं।" },
      { q: "ट्रायल एक्सेस कैसे प्राप्त करें?", a: "इंस्टॉल करने के बाद बस ऐप खोलें। ट्रायल स्वचालित रूप से मिलता है — कोई साइनअप, कार्ड, ईमेल नहीं। बस उपयोग करें।" },
      { q: "स्पीड कैसी है?", a: "आपके इंटरनेट की पूरी स्पीड। 4K में YouTube, बिना लैग के वीडियो कॉल, सिंगल-स्ट्रीम डाउनलोड। VLESS आपकी थ्रूपुट को मुश्किल से छूता है।" },
      { q: "क्या आप लॉग रखते हैं?", a: "नहीं। हम रिकॉर्ड नहीं करते कि आप क्या करते हैं, कहाँ जाते हैं या कितना ट्रैफिक उपयोग करते हैं। स्टोर करने को कुछ नहीं — लीक होने को कुछ नहीं।" },
      { q: "इसकी कीमत क्या है?", a: "ट्रायल एक्सेस ऐप के अंदर मुफ्त है। उसके बाद — महीने के कुछ पैसे, कोई नकली सब्सक्रिप्शन या छिपे शुल्क नहीं।" },
    ],
  },
  cta: { tag: "/ 3 सेकंड में इंटरनेट", titleA: "डाउनलोड करें", titleB: "आनंद लें", primary: "iOS के लिए डाउनलोड करें", secondary: "Android के लिए डाउनलोड करें" },
  trial: { tag: "/ मुफ्त ट्रायल", titleA: "पूरी तरह मुफ्त", titleB: "ट्रायल एक्सेस", body: "अभी डाउनलोड करें — और एक मिनट में आप कनेक्ट हो जाएंगे। कोई कार्ड, कोई साइनअप, कोई सब्सक्रिप्शन नहीं।", ctaPrimary: "डाउनलोड करें" },
  servers: { tag: "/ सर्वर का चुनाव", titleA: "सर्वर", titleB: "दुनिया भर में", body: "एक टैप में अपनी ज़रूरत के देशों के बीच स्विच करें या सबसे कम पिंग वाला स्थान चुनें — wharp प्रतिक्रिया गति के अनुसार सर्वरों को स्वचालित रूप से क्रमबद्ध करता है।" },
  footer: { rights: "© 2026 wharp. सर्वाधिकार सुरक्षित।", privacy: "गोपनीयता", terms: "शर्तें", support: "सहायता" },
  meta: { title: "wharp — VLESS ऐप। 3 सेकंड में बिना सीमाओं का इंटरनेट।", description: "wharp इंस्टॉल करें, एक बटन दबाएं और पूरा इंटरनेट वापस पाएं। VLESS तकनीक, मुफ्त ट्रायल, कोई कुंजी या सेटिंग्स नहीं।" },
};

const ar: Dict = {
  nav: { why: "لماذا Wharp؟", how: "كيف يعمل", faq: "أسئلة", download: "تحميل" },
  hero: {
    badge: "ضمن أفضل 10 تطبيقات في روسيا",
    titleA: "إنترنت", titleB: "بلا حدود",
    sub: "مُسرّع شبكة حديث. حمّل، افتح وشغّل. بدون مفاتيح، بدون إعدادات، بدون صداع.",
    ctaPrimary: "تحميل لـ iOS", ctaSecondary: "كيف يعمل", version: "v2.4",
    stats: [
      { v: "5 ثوانٍ", l: "من التثبيت إلى الاتصال" },
      { v: "<10ms", l: "متوسط البينغ" },
      { v: "4K", l: "بلا تخزين مؤقت" },
      { v: "+50", l: "خوادم حول العالم" },
    ],
  },
  marquee: ["VLESS", "بدون مفاتيح", "نقرة واحدة", "تجربة مجانية", "واجهة أصلية", "بدون سجلات", "تشفير", "يعمل في كل مكان", "iOS · Android", "سرعة 4K"],
  how: {
    tag: "/ كيف يعمل", titleA: "خطوتان", titleB: "وأنت متصل",
    intro: "بدون مفاتيح، بدون إعدادات، بدون تعقيد. حمّل التطبيق — والباقي قمنا به من أجلك.",
    step: "خطوة",
    steps: [
      { n: "01", title: "حمّل التطبيق", body: "افتح App Store أو Google Play وثبّت wharp على هاتفك." },
      { n: "02", title: "شغّله", body: "افتح التطبيق وانقر زرًا كبيرًا — كل شيء يعمل فورًا." },
    ],
  },
  why: {
    tag: "/ لماذا wharp", titleA: "بسيط", titleB: "سريع",
    items: [
      { title: "تقنية VLESS", body: "أحدث بروتوكول لعام 2026. مستقر على أي شبكة، ولا يتأثر بقيود السرعة." },
      { title: "بدون مفاتيح", body: "انسَ الإعدادات وروابط VMess وبوتات تيليجرام بالاشتراكات. افتح التطبيق — يعمل ببساطة." },
      { title: "تجربة مجانية", body: "الوصول التجريبي يُمنح داخل التطبيق مباشرة. بدون بطاقات، بدون تسجيل، بدون وعود." },
      { title: "سرعة بدون خسارة", body: "YouTube بدقة 4K، مكالمات بدون تأخير، تنزيلات بسرعة الإنترنت الكاملة. كأن لا شيء بينك وبين الإنترنت." },
      { title: "يعمل في كل مكان", body: "بينما تفقد التطبيقات الأخرى الاتصال — يستمر wharp على VLESS بالعمل بثبات على أي شبكة." },
      { title: "صفر سجلات", body: "لا نعرف من أنت، ولا ماذا تشاهد، ولا أين تذهب. ولا نريد أن نعرف — هكذا أكثر أمانًا." },
    ],
  },
  faq: {
    tag: "/ أسئلة", titleA: "أسئلة", titleB: "متكررة",
    items: [
      { q: "هل الاتصال مستقر إلى هذه الدرجة فعلًا؟", a: "نعم. wharp مبني على بروتوكول VLESS الحديث — مصمم لاتصال مستقر وسريع. يعمل حيث تفقد التطبيقات الأخرى سرعتها." },
      { q: "هل عليّ إدخال مفتاح أو إعداد؟", a: "لا. هذا هو جوهر wharp — تحمّل التطبيق وتفتحه فتحصل على تجربة عاملة فورًا. بدون مفاتيح أو روابط أو أدلة من 10 صفحات." },
      { q: "كيف أحصل على وصول تجريبي؟", a: "فقط افتح التطبيق بعد التثبيت. التجربة تُمنح تلقائيًا — بدون تسجيل، بدون بطاقة، بدون بريد. فقط استخدمه." },
      { q: "ماذا عن السرعة؟", a: "السرعة الكاملة لإنترنتك. YouTube بدقة 4K، مكالمات فيديو بدون تأخير، تنزيلات بتدفق واحد. VLESS لا يكاد يؤثر على سرعتك." },
      { q: "هل تحتفظون بسجلات؟", a: "لا. لا نسجل ما تفعله أو أين تذهب أو كم تستهلك من بيانات. لا شيء للحفظ — لا شيء للتسريب." },
      { q: "كم التكلفة؟", a: "الوصول التجريبي مجاني داخل التطبيق. بعد ذلك — قروش في الشهر، بدون اشتراكات وهمية أو رسوم خفية." },
    ],
  },
  cta: { tag: "/ إنترنت في 3 ثوانٍ", titleA: "حمّل", titleB: "استمتع", primary: "تحميل لـ iOS", secondary: "تحميل لـ Android" },
  trial: { tag: "/ تجربة مجانية", titleA: "وصول تجريبي", titleB: "مجاني تمامًا", body: "حمّل الآن — وخلال دقيقة ستكون متصلًا. بدون بطاقة، بدون تسجيل، بدون اشتراكات.", ctaPrimary: "حمّل" },
  servers: { tag: "/ اختيار الخوادم", titleA: "خوادم", titleB: "حول العالم", body: "بدّل بين البلدان التي تحتاجها بنقرة واحدة أو اختر الموقع الأقل بينغًا — wharp يرتب الخوادم تلقائيًا حسب سرعة الاستجابة." },
  footer: { rights: "© 2026 wharp. جميع الحقوق محفوظة.", privacy: "الخصوصية", terms: "الشروط", support: "الدعم" },
  meta: { title: "wharp — تطبيق VLESS. إنترنت بلا حدود في 3 ثوانٍ.", description: "ثبّت wharp، انقر زرًا واحدًا واستعد الإنترنت بأكمله. تقنية VLESS، تجربة مجانية، بدون مفاتيح أو إعدادات." },
};

const tr: Dict = {
  nav: { why: "Neden Wharp?", how: "Nasıl çalışır", faq: "Sorular", download: "İndir" },
  hero: {
    badge: "Rusya'da ilk 10 uygulama",
    titleA: "İnternet", titleB: "Sınırsız",
    sub: "Modern bir ağ hızlandırıcı. İndir, aç ve çalıştır. Anahtar yok, ayar yok, baş ağrısı yok.",
    ctaPrimary: "iOS için indir", ctaSecondary: "Nasıl çalışır", version: "v2.4",
    stats: [
      { v: "5 sn", l: "Kurulumdan bağlantıya" },
      { v: "<10ms", l: "Ortalama ping" },
      { v: "4K", l: "Tamponlama yok" },
      { v: "50+", l: "Dünya çapında sunucu" },
    ],
  },
  marquee: ["VLESS", "Anahtar yok", "1 dokunuş", "Ücretsiz deneme", "Yerel arayüz", "Kayıt yok", "Şifreleme", "Her yerde çalışır", "iOS · Android", "4K hız"],
  how: {
    tag: "/ nasıl çalışır", titleA: "İki adım", titleB: "Ve çevrimiçisin",
    intro: "Anahtar yok, yapılandırma yok, uğraş yok. Uygulamayı indir — gerisini senin için yaptık.",
    step: "Adım",
    steps: [
      { n: "01", title: "Uygulamayı indir", body: "App Store veya Google Play'i aç ve telefonuna wharp'ı kur." },
      { n: "02", title: "Aç", body: "Uygulamayı aç ve büyük bir düğmeye dokun — her şey anında çalışır." },
    ],
  },
  why: {
    tag: "/ neden wharp", titleA: "Basit", titleB: "Hızlı",
    items: [
      { title: "VLESS teknolojisi", body: "2026'nın en modern protokolü. Her ağda stabil, hız kısıtlamalarından etkilenmez." },
      { title: "Anahtar yok", body: "Yapılandırmaları, VMess bağlantılarını ve aboneli Telegram botlarını unut. Uygulamayı aç — çalışıyor." },
      { title: "Ücretsiz deneme", body: "Deneme erişimi doğrudan uygulama içinde verilir. Kart yok, kayıt yok, vaat yok." },
      { title: "Kayıpsız hız", body: "4K YouTube, gecikmesiz aramalar, tam internet hızında indirmeler. Sanki arada hiçbir şey yokmuş gibi." },
      { title: "Her yerde çalışır", body: "Diğer uygulamalar bağlantıyı kaybederken — VLESS üzerindeki wharp herhangi bir ağda stabil çalışmaya devam eder." },
      { title: "Sıfır kayıt", body: "Kim olduğunu, ne izlediğini ya da nereye gittiğini bilmiyoruz. Bilmek de istemiyoruz — böylesi daha güvenli." },
    ],
  },
  faq: {
    tag: "/ sorular", titleA: "Sık sorulan", titleB: "sorular",
    items: [
      { q: "Bağlantı gerçekten bu kadar stabil mi?", a: "Evet. wharp, modern VLESS protokolü üzerine inşa edilmiştir — stabil ve hızlı bir bağlantı için tasarlanmıştır. Diğer uygulamaların hız kaybettiği yerlerde çalışır." },
      { q: "Anahtar veya yapılandırma girmem gerekiyor mu?", a: "Hayır. wharp'ın bütün amacı bu — uygulamayı indirir, açar ve anında çalışan bir deneme alırsınız. Anahtar, bağlantı veya 10 sayfalık kılavuz yok." },
      { q: "Deneme erişimini nasıl alırım?", a: "Kurulumdan sonra uygulamayı açmanız yeterli. Deneme otomatik olarak verilir — kayıt, kart, e-posta yok. Sadece kullanın." },
      { q: "Hız nasıl?", a: "İnternetinizin tam hızı. 4K YouTube, gecikmesiz görüntülü aramalar, tek akışlı indirmeler. VLESS hızınızı neredeyse hiç etkilemez." },
      { q: "Kayıt tutuyor musunuz?", a: "Hayır. Ne yaptığınızı, nereye gittiğinizi veya ne kadar trafik kullandığınızı kaydetmiyoruz. Saklanacak hiçbir şey — sızdırılacak hiçbir şey yok." },
      { q: "Fiyatı nedir?", a: "Deneme erişimi uygulama içinde ücretsiz. Sonrasında — ayda kuruşlar, sahte abonelik veya gizli ücret yok." },
    ],
  },
  cta: { tag: "/ 3 saniyede internet", titleA: "İndir", titleB: "Tadını çıkar", primary: "iOS için indir", secondary: "Android için indir" },
  trial: { tag: "/ ücretsiz deneme", titleA: "Tamamen ücretsiz", titleB: "deneme erişimi", body: "Şimdi indir — bir dakika içinde bağlanacaksın. Kart yok, kayıt yok, abonelik yok.", ctaPrimary: "İndir" },
  servers: { tag: "/ sunucu seçimi", titleA: "Sunucular", titleB: "tüm dünyada", body: "İhtiyacın olan ülkeler arasında tek dokunuşla geçiş yap veya en düşük pingli konumu seç — wharp sunucuları yanıt hızına göre otomatik sıralar." },
  footer: { rights: "© 2026 wharp. Tüm hakları saklıdır.", privacy: "Gizlilik", terms: "Şartlar", support: "Destek" },
  meta: { title: "wharp — VLESS uygulaması. 3 saniyede sınırsız internet.", description: "wharp'ı kur, bir düğmeye dokun ve tüm interneti geri al. VLESS teknolojisi, ücretsiz deneme, anahtar veya ayar yok." },
};

export const DICTS: Record<Locale, Dict> = { ru, en, es, de, fr, pt, zh, ja, ko, hi, ar, tr };

export function resolveLocale(input: string | undefined): Locale {
  if (!input) return DEFAULT_LOCALE;
  return (LOCALES as readonly string[]).includes(input) ? (input as Locale) : DEFAULT_LOCALE;
}

export function localePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
}
