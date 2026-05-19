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

const es: Dict = {
  nav: { why: "Ventajas", how: "Cómo funciona", faq: "FAQ", download: "Descargar" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Mejora tu", titleB: "red",
    sub: "Un cliente VLESS moderno. Conéctate a cualquier servidor en un toque: rápido, cifrado, sin registros.",
    ctaPrimary: "Descargar para iOS", ctaSecondary: "Cómo funciona", version: "v2.4",
    stats: [
      { v: "20ms", l: "Latencia media" },
      { v: "1 toque", l: "Conexión" },
      { v: "0", l: "Registros" },
      { v: "40+", l: "Ubicaciones" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 toque", "Sin logs", "Cifrado", "Sin rastreo", "iOS nativo", "Servidor propio"],
  how: {
    tag: "/ cómo funciona", titleA: "El atajo", titleB: "a la libertad real",
    intro: "Dos pasos. Sin dramas de configuración. Sin cuentas, sin email, sin telemetría.",
    step: "Paso",
    steps: [
      { n: "01", title: "Consigue tu config", body: "Obtén un enlace VLESS, XRAY-CORE o WireGuard de cualquier proveedor." },
      { n: "02", title: "Pega y conecta", body: "Abre wharp, pega el enlace. Un toque y estás cifrado." },
    ],
  },
  why: {
    tag: "/ por qué wharp", titleA: "Velocidad cifrada", titleB: "que se siente.",
    items: [
      { title: "Conexión en 1 toque", body: "Del teléfono bloqueado a totalmente cifrado en menos de un segundo." },
      { title: "XRAY-CORE + Reality", body: "Ofuscación moderna que sobrevive a las redes más estrictas." },
      { title: "Velocidad WireGuard", body: "Construido sobre el protocolo VPN más rápido." },
      { title: "Cero registros", body: "No vemos lo que haces. Nada que guardar." },
      { title: "Tu propio servidor", body: "Compatible con cualquier config estándar." },
      { title: "iOS nativo", body: "Construido desde cero para Apple Silicon." },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "Preguntas,", titleB: "respondidas.",
    items: [
      { q: "¿Es realmente seguro?", a: "Sí. wharp usa estándares modernos de cifrado y no almacena datos personales." },
      { q: "¿Puedo usar mi propio servidor?", a: "Por supuesto. wharp funciona con cualquier config estándar." },
      { q: "¿Dónde consigo una clave?", a: "Cualquier proveedor que soporte XRAY-CORE o WireGuard te dará una." },
      { q: "¿Registráis algo?", a: "No. Sin registros de tráfico ni de conexión." },
      { q: "¿Cuánto cuesta?", a: "La app es gratis. El acceso al servidor depende del proveedor." },
    ],
  },
  cta: { tag: "/ un toque a la libertad", titleA: "Listo cuando", titleB: "tú lo estés.", primary: "Descargar para iOS", secondary: "Conseguir una clave →" },
  footer: { rights: "© 2026 wharp. Todos los derechos reservados.", privacy: "Privacidad", terms: "Términos", support: "Soporte" },
  meta: { title: "wharp — Mejora tu red. Cliente VLESS moderno.", description: "wharp es un cliente VLESS minimalista." },
};

const de: Dict = {
  nav: { why: "Warum wir", how: "So funktioniert's", faq: "FAQ", download: "Download" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Verbessere dein", titleB: "netzwerk",
    sub: "Ein moderner VLESS-Client. Verbinde dich mit einem Tipp zu jedem Server.",
    ctaPrimary: "Für iOS laden", ctaSecondary: "So funktioniert's", version: "v2.4",
    stats: [
      { v: "20ms", l: "Ø Latenz" },
      { v: "1 Tipp", l: "Verbindung" },
      { v: "0", l: "Logs" },
      { v: "40+", l: "Standorte" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1-Tipp", "Keine Logs", "Verschlüsselt", "Kein Tracking", "Natives iOS", "Eigener Server"],
  how: {
    tag: "/ so funktioniert's", titleA: "Die Abkürzung", titleB: "zu echter Freiheit",
    intro: "Zwei Schritte. Kein Konfigurations-Drama. Keine Accounts, keine Telemetrie.",
    step: "Schritt",
    steps: [
      { n: "01", title: "Hol dir deinen Config", body: "Schnapp dir einen VLESS-, XRAY-CORE- oder WireGuard-Link." },
      { n: "02", title: "Einfügen & verbinden", body: "Öffne wharp, füge den Link ein. Ein Tipp und du bist verschlüsselt." },
    ],
  },
  why: {
    tag: "/ warum wharp", titleA: "Verschlüsselte Geschwindigkeit", titleB: "die man fühlt.",
    items: [
      { title: "1-Tipp Verbindung", body: "Vom gesperrten Telefon zu voll verschlüsselt in unter einer Sekunde." },
      { title: "XRAY-CORE + Reality", body: "Moderne Verschleierung, die selbst strengste Netze überlebt." },
      { title: "WireGuard Speed", body: "Auf dem schnellsten VPN-Protokoll aufgebaut." },
      { title: "Null Logs", body: "Wir sehen nicht, was du tust." },
      { title: "Eigener Server", body: "Kompatibel mit jedem Standard-Config." },
      { title: "Natives iOS", body: "Von Grund auf für Apple Silicon gebaut." },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "Fragen,", titleB: "beantwortet.",
    items: [
      { q: "Ist es wirklich sicher?", a: "Ja. wharp nutzt moderne Verschlüsselungsstandards." },
      { q: "Kann ich meinen eigenen Server nutzen?", a: "Natürlich. wharp arbeitet mit jedem Standard-Config." },
      { q: "Woher bekomme ich einen Config-Schlüssel?", a: "Jeder Anbieter, der XRAY-CORE oder WireGuard unterstützt." },
      { q: "Loggt ihr irgendwas?", a: "Nein. Keine Traffic-Logs, keine Verbindungs-Logs." },
      { q: "Was kostet es?", a: "Die App ist kostenlos." },
    ],
  },
  cta: { tag: "/ ein tipp zur freiheit", titleA: "Bereit, wenn", titleB: "du es bist.", primary: "Für iOS laden", secondary: "Config holen →" },
  footer: { rights: "© 2026 wharp. Alle Rechte vorbehalten.", privacy: "Datenschutz", terms: "AGB", support: "Support" },
  meta: { title: "wharp — Verbessere dein Netzwerk.", description: "wharp ist ein minimalistischer VLESS-Client." },
};

const fr: Dict = {
  nav: { why: "Pourquoi nous", how: "Comment ça marche", faq: "FAQ", download: "Télécharger" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Améliore ton", titleB: "réseau",
    sub: "Un client VLESS moderne. Connecte-toi à n'importe quel serveur en un tap — rapide, chiffré, sans logs.",
    ctaPrimary: "Télécharger pour iOS", ctaSecondary: "Comment ça marche", version: "v2.4",
    stats: [
      { v: "20ms", l: "Latence moy." },
      { v: "1 tap", l: "Connexion" },
      { v: "0", l: "Logs stockés" },
      { v: "40+", l: "Emplacements" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 tap", "Zéro log", "Chiffré", "Sans tracking", "iOS natif", "Auto-hébergé"],
  how: {
    tag: "/ comment ça marche", titleA: "Le raccourci", titleB: "vers la vraie liberté",
    intro: "Deux étapes. Pas de drame de configuration. Pas de compte, pas d'email.",
    step: "Étape",
    steps: [
      { n: "01", title: "Récupère ta config", body: "Prends un lien VLESS, XRAY-CORE ou WireGuard chez n'importe quel fournisseur." },
      { n: "02", title: "Colle & connecte", body: "Ouvre wharp, colle le lien. Un tap et tu es chiffré." },
    ],
  },
  why: {
    tag: "/ pourquoi wharp", titleA: "Vitesse chiffrée", titleB: "que tu ressens.",
    items: [
      { title: "Connexion 1 tap", body: "Du téléphone verrouillé au chiffrement total en moins d'une seconde." },
      { title: "XRAY-CORE + Reality", body: "Obfuscation moderne qui survit aux réseaux les plus stricts." },
      { title: "Vitesse WireGuard", body: "Construit sur le protocole VPN le plus rapide." },
      { title: "Zéro log", body: "On ne voit pas ce que tu fais." },
      { title: "Ton propre serveur", body: "Compatible avec toute config standard." },
      { title: "iOS natif", body: "Construit depuis zéro pour Apple Silicon." },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "Questions,", titleB: "réponses.",
    items: [
      { q: "Est-ce vraiment sûr ?", a: "Oui. wharp utilise des standards de chiffrement modernes." },
      { q: "Puis-je utiliser mon serveur ?", a: "Bien sûr. wharp fonctionne avec toute config standard." },
      { q: "Où obtenir une clé ?", a: "Chez tout fournisseur supportant XRAY-CORE ou WireGuard." },
      { q: "Loggez-vous quelque chose ?", a: "Non. Aucun log de trafic ni de connexion." },
      { q: "Combien ça coûte ?", a: "L'app est gratuite." },
    ],
  },
  cta: { tag: "/ un tap vers la liberté", titleA: "Prêt quand", titleB: "tu l'es.", primary: "Télécharger pour iOS", secondary: "Obtenir une clé →" },
  footer: { rights: "© 2026 wharp. Tous droits réservés.", privacy: "Confidentialité", terms: "Conditions", support: "Support" },
  meta: { title: "wharp — Améliore ton réseau.", description: "wharp est un client VLESS minimaliste." },
};

const pt: Dict = {
  nav: { why: "Vantagens", how: "Como funciona", faq: "FAQ", download: "Baixar" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Aprimore sua", titleB: "rede",
    sub: "Um cliente VLESS moderno. Conecte-se a qualquer servidor com um toque — rápido, criptografado, sem logs.",
    ctaPrimary: "Baixar para iOS", ctaSecondary: "Como funciona", version: "v2.4",
    stats: [
      { v: "20ms", l: "Latência média" },
      { v: "1 toque", l: "Conexão" },
      { v: "0", l: "Logs armazenados" },
      { v: "40+", l: "Localizações" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 toque", "Sem logs", "Criptografado", "Sem rastreio", "iOS nativo", "Servidor próprio"],
  how: {
    tag: "/ como funciona", titleA: "O atalho", titleB: "para a liberdade real",
    intro: "Dois passos. Sem drama de configuração. Sem contas, sem email.",
    step: "Passo",
    steps: [
      { n: "01", title: "Pegue sua config", body: "Pegue um link VLESS, XRAY-CORE ou WireGuard de qualquer provedor." },
      { n: "02", title: "Cole e conecte", body: "Abra o wharp, cole o link. Um toque e está criptografado." },
    ],
  },
  why: {
    tag: "/ por que wharp", titleA: "Velocidade criptografada", titleB: "que se sente.",
    items: [
      { title: "Conexão em 1 toque", body: "Do telefone bloqueado a totalmente criptografado em menos de um segundo." },
      { title: "XRAY-CORE + Reality", body: "Ofuscação moderna que sobrevive às redes mais rígidas." },
      { title: "Velocidade WireGuard", body: "Construído no protocolo VPN mais rápido." },
      { title: "Zero logs", body: "Não vemos o que você faz." },
      { title: "Seu próprio servidor", body: "Compatível com qualquer config padrão." },
      { title: "iOS nativo", body: "Construído do zero para Apple Silicon." },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "Perguntas,", titleB: "respondidas.",
    items: [
      { q: "É realmente seguro?", a: "Sim. wharp usa padrões modernos de criptografia." },
      { q: "Posso usar meu servidor?", a: "Claro. wharp funciona com qualquer config padrão." },
      { q: "Onde consigo uma chave?", a: "Em qualquer provedor com suporte a XRAY-CORE ou WireGuard." },
      { q: "Vocês logam algo?", a: "Não. Nenhum log de tráfego ou conexão." },
      { q: "Quanto custa?", a: "O app é grátis." },
    ],
  },
  cta: { tag: "/ um toque à liberdade", titleA: "Pronto quando", titleB: "você estiver.", primary: "Baixar para iOS", secondary: "Obter chave →" },
  footer: { rights: "© 2026 wharp. Todos os direitos reservados.", privacy: "Privacidade", terms: "Termos", support: "Suporte" },
  meta: { title: "wharp — Aprimore sua rede.", description: "wharp é um cliente VLESS minimalista." },
};

const zh: Dict = {
  nav: { why: "为什么", how: "工作原理", faq: "常见问题", download: "下载" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "升级你的", titleB: "网络",
    sub: "一款现代的 VLESS 客户端。一键连接任意服务器 — 快速、加密、零日志、无妥协。",
    ctaPrimary: "下载 iOS 版", ctaSecondary: "工作原理", version: "v2.4",
    stats: [
      { v: "20毫秒", l: "平均延迟" },
      { v: "一键", l: "连接" },
      { v: "0", l: "日志存储" },
      { v: "40+", l: "节点" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "一键连接", "零日志", "加密", "无追踪", "原生 iOS", "自托管"],
  how: {
    tag: "/ 工作原理", titleA: "通往自由的", titleB: "捷径",
    intro: "两步搞定。无需复杂配置。无账户、无邮箱、无遥测。",
    step: "步骤",
    steps: [
      { n: "01", title: "获取你的配置", body: "从任意提供商获取 VLESS、XRAY-CORE 或 WireGuard 链接。" },
      { n: "02", title: "粘贴并连接", body: "打开 wharp,粘贴链接。一键即加密。" },
    ],
  },
  why: {
    tag: "/ 为什么选 wharp", titleA: "可感知的", titleB: "加密速度。",
    items: [
      { title: "一键连接", body: "从锁屏到完全加密不到一秒。" },
      { title: "XRAY-CORE + Reality", body: "现代混淆,可穿透最严格的网络。" },
      { title: "WireGuard 速度", body: "基于最快的 VPN 协议构建。" },
      { title: "零日志", body: "我们看不到你做什么。" },
      { title: "自带服务器", body: "兼容任何标准配置。" },
      { title: "原生 iOS", body: "为 Apple Silicon 从零构建。" },
    ],
  },
  faq: {
    tag: "/ 常见问题", titleA: "问题,", titleB: "已解答。",
    items: [
      { q: "真的安全吗?", a: "是的。wharp 使用现代加密标准,不存储任何个人数据。" },
      { q: "可以用自己的服务器吗?", a: "当然可以。wharp 支持任何标准配置。" },
      { q: "在哪里获取配置密钥?", a: "任何支持 XRAY-CORE 或 WireGuard 的提供商。" },
      { q: "你们记录日志吗?", a: "不记录。无流量、连接或分析日志。" },
      { q: "多少钱?", a: "wharp 应用免费。" },
    ],
  },
  cta: { tag: "/ 一键通往自由", titleA: "你准备好,", titleB: "随时出发。", primary: "下载 iOS 版", secondary: "获取配置密钥 →" },
  footer: { rights: "© 2026 wharp. 保留所有权利。", privacy: "隐私", terms: "条款", support: "支持" },
  meta: { title: "wharp — 升级你的网络。现代 VLESS 客户端。", description: "wharp 是基于 XRAY-CORE 和 WireGuard 的极简 VLESS 客户端。" },
};

const ja: Dict = {
  nav: { why: "選ばれる理由", how: "使い方", faq: "FAQ", download: "ダウンロード" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "あなたの", titleB: "ネットワーク",
    sub: "モダンな VLESS クライアント。ワンタップで任意のサーバーに接続 — 高速、暗号化、ログなし。",
    ctaPrimary: "iOS 版をダウンロード", ctaSecondary: "使い方", version: "v2.4",
    stats: [
      { v: "20ms", l: "平均遅延" },
      { v: "1タップ", l: "接続" },
      { v: "0", l: "ログ保存" },
      { v: "40+", l: "拠点" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "ワンタップ", "ログなし", "暗号化", "追跡なし", "ネイティブ iOS", "セルフホスト"],
  how: {
    tag: "/ 使い方", titleA: "本当の自由への", titleB: "近道",
    intro: "たった 2 ステップ。設定の煩わしさなし。アカウントもメールも不要。",
    step: "ステップ",
    steps: [
      { n: "01", title: "設定を入手", body: "任意のプロバイダから VLESS、XRAY-CORE または WireGuard リンクを取得。" },
      { n: "02", title: "貼り付けて接続", body: "wharp を開いてリンクを貼り付け。ワンタップで暗号化。" },
    ],
  },
  why: {
    tag: "/ wharp が選ばれる理由", titleA: "感じられる", titleB: "暗号化速度。",
    items: [
      { title: "1タップ接続", body: "ロック画面から完全暗号化まで 1 秒未満。" },
      { title: "XRAY-CORE + Reality", body: "厳しいネットワークでも生き残るモダンな難読化。" },
      { title: "WireGuard の速度", body: "最速の VPN プロトコル上に構築。" },
      { title: "ログゼロ", body: "あなたの行動は見えません。" },
      { title: "自前サーバー", body: "あらゆる標準設定に対応。" },
      { title: "ネイティブ iOS", body: "Apple Silicon 向けにゼロから構築。" },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "質問,", titleB: "回答。",
    items: [
      { q: "本当に安全?", a: "はい。wharp は最新の暗号化標準を使用し、個人データを保存しません。" },
      { q: "自分のサーバーは使える?", a: "もちろん。あらゆる標準設定で動作します。" },
      { q: "設定キーはどこで?", a: "XRAY-CORE または WireGuard 対応の任意のプロバイダから。" },
      { q: "ログは取得しますか?", a: "いいえ。トラフィックも接続もログを取りません。" },
      { q: "料金は?", a: "アプリは無料です。" },
    ],
  },
  cta: { tag: "/ 自由への1タップ", titleA: "あなたの", titleB: "準備ができ次第。", primary: "iOS 版をダウンロード", secondary: "設定キーを取得 →" },
  footer: { rights: "© 2026 wharp. All rights reserved.", privacy: "プライバシー", terms: "規約", support: "サポート" },
  meta: { title: "wharp — ネットワークをアップグレード。", description: "wharp は XRAY-CORE と WireGuard 上に構築されたミニマルな VLESS クライアント。" },
};

const ko: Dict = {
  nav: { why: "이유", how: "사용법", faq: "FAQ", download: "다운로드" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "당신의", titleB: "네트워크 업그레이드",
    sub: "현대적인 VLESS 클라이언트. 한 번의 탭으로 모든 서버에 연결 — 빠르고, 암호화되며, 로그 없음.",
    ctaPrimary: "iOS용 다운로드", ctaSecondary: "사용법", version: "v2.4",
    stats: [
      { v: "20ms", l: "평균 지연" },
      { v: "1탭", l: "연결" },
      { v: "0", l: "로그 저장" },
      { v: "40+", l: "위치" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "원탭", "로그 없음", "암호화", "추적 없음", "네이티브 iOS", "셀프 호스팅"],
  how: {
    tag: "/ 사용법", titleA: "진정한 자유로의", titleB: "지름길",
    intro: "단 두 단계. 복잡한 설정 없음. 계정도 이메일도 필요 없음.",
    step: "단계",
    steps: [
      { n: "01", title: "설정 받기", body: "모든 제공업체에서 VLESS, XRAY-CORE 또는 WireGuard 링크를 가져오세요." },
      { n: "02", title: "붙여넣고 연결", body: "wharp를 열고 링크 붙여넣기. 한 번의 탭으로 암호화." },
    ],
  },
  why: {
    tag: "/ wharp를 선택하는 이유", titleA: "느낄 수 있는", titleB: "암호화 속도.",
    items: [
      { title: "1탭 연결", body: "잠금 화면에서 완전 암호화까지 1초 미만." },
      { title: "XRAY-CORE + Reality", body: "가장 엄격한 네트워크에서도 살아남는 현대적 난독화." },
      { title: "WireGuard 속도", body: "가장 빠른 VPN 프로토콜 기반." },
      { title: "제로 로그", body: "당신이 하는 일을 우리는 보지 않습니다." },
      { title: "자체 서버", body: "모든 표준 설정과 호환." },
      { title: "네이티브 iOS", body: "Apple Silicon용으로 처음부터 제작." },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "질문,", titleB: "답변.",
    items: [
      { q: "정말 안전한가요?", a: "네. wharp는 현대 암호화 표준을 사용합니다." },
      { q: "내 서버를 사용할 수 있나요?", a: "물론입니다. 모든 표준 설정과 작동합니다." },
      { q: "설정 키는 어디서?", a: "XRAY-CORE 또는 WireGuard를 지원하는 모든 제공업체." },
      { q: "로그를 남기나요?", a: "아니요. 트래픽이나 연결 로그가 없습니다." },
      { q: "얼마인가요?", a: "앱은 무료입니다." },
    ],
  },
  cta: { tag: "/ 자유로 가는 한 번의 탭", titleA: "당신이", titleB: "준비되면.", primary: "iOS용 다운로드", secondary: "설정 키 받기 →" },
  footer: { rights: "© 2026 wharp. 모든 권리 보유.", privacy: "개인정보", terms: "약관", support: "지원" },
  meta: { title: "wharp — 네트워크를 업그레이드하세요.", description: "wharp는 미니멀한 VLESS 클라이언트입니다." },
};

const hi: Dict = {
  nav: { why: "क्यों हम", how: "कैसे काम करता है", faq: "सवाल", download: "डाउनलोड" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "अपने नेटवर्क को", titleB: "अपग्रेड करें",
    sub: "एक आधुनिक VLESS क्लाइंट। एक टैप में किसी भी सर्वर से जुड़ें — तेज़, एन्क्रिप्टेड, बिना लॉग।",
    ctaPrimary: "iOS के लिए डाउनलोड", ctaSecondary: "कैसे काम करता है", version: "v2.4",
    stats: [
      { v: "20ms", l: "औसत विलंब" },
      { v: "1 टैप", l: "कनेक्शन" },
      { v: "0", l: "लॉग संग्रहीत" },
      { v: "40+", l: "स्थान" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 टैप", "बिना लॉग", "एन्क्रिप्टेड", "बिना ट्रैकिंग", "मूल iOS", "स्वयं-होस्ट"],
  how: {
    tag: "/ कैसे काम करता है", titleA: "सच्ची आज़ादी का", titleB: "शॉर्टकट",
    intro: "दो कदम। कोई कॉन्फ़िगरेशन ड्रामा नहीं। कोई खाता नहीं।",
    step: "चरण",
    steps: [
      { n: "01", title: "अपना कॉन्फ़िग पाएं", body: "किसी भी प्रदाता से VLESS, XRAY-CORE या WireGuard लिंक प्राप्त करें।" },
      { n: "02", title: "पेस्ट और कनेक्ट करें", body: "wharp खोलें, लिंक पेस्ट करें। एक टैप और आप एन्क्रिप्टेड हैं।" },
    ],
  },
  why: {
    tag: "/ wharp क्यों", titleA: "एन्क्रिप्टेड गति", titleB: "जिसे आप महसूस करते हैं।",
    items: [
      { title: "1-टैप कनेक्ट", body: "लॉक फ़ोन से पूरी तरह एन्क्रिप्टेड एक सेकंड से कम में।" },
      { title: "XRAY-CORE + Reality", body: "सख्त नेटवर्क में भी जीवित आधुनिक ऑब्फ़स्केशन।" },
      { title: "WireGuard गति", body: "सबसे तेज़ VPN प्रोटोकॉल पर बनाया गया।" },
      { title: "शून्य लॉग", body: "हम नहीं देखते कि आप क्या करते हैं।" },
      { title: "अपना सर्वर लाएं", body: "किसी भी मानक कॉन्फ़िग के अनुकूल।" },
      { title: "मूल iOS", body: "Apple Silicon के लिए शुरू से बनाया गया।" },
    ],
  },
  faq: {
    tag: "/ faq", titleA: "सवाल,", titleB: "जवाब।",
    items: [
      { q: "क्या यह वाकई सुरक्षित है?", a: "हां। wharp आधुनिक एन्क्रिप्शन मानकों का उपयोग करता है।" },
      { q: "क्या मैं अपना सर्वर उपयोग कर सकता हूं?", a: "बिल्कुल। किसी भी मानक कॉन्फ़िग के साथ काम करता है।" },
      { q: "कॉन्फ़िग कुंजी कहां मिलेगी?", a: "XRAY-CORE या WireGuard का समर्थन करने वाला कोई भी प्रदाता।" },
      { q: "क्या आप कुछ भी लॉग करते हैं?", a: "नहीं। कोई ट्रैफ़िक या कनेक्शन लॉग नहीं।" },
      { q: "कीमत कितनी है?", a: "ऐप मुफ़्त है।" },
    ],
  },
  cta: { tag: "/ आज़ादी के लिए एक टैप", titleA: "तैयार जब", titleB: "आप हों।", primary: "iOS के लिए डाउनलोड", secondary: "कॉन्फ़िग कुंजी प्राप्त करें →" },
  footer: { rights: "© 2026 wharp. सर्वाधिकार सुरक्षित।", privacy: "गोपनीयता", terms: "शर्तें", support: "सहायता" },
  meta: { title: "wharp — अपने नेटवर्क को अपग्रेड करें।", description: "wharp एक न्यूनतम VLESS क्लाइंट है।" },
};

const ar: Dict = {
  nav: { why: "لماذا نحن", how: "كيف يعمل", faq: "الأسئلة", download: "تحميل" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "طوّر", titleB: "شبكتك",
    sub: "عميل VLESS عصري. اتصل بأي خادم بنقرة واحدة — سريع، مشفّر، بدون سجلات.",
    ctaPrimary: "حمّل لـ iOS", ctaSecondary: "كيف يعمل", version: "v2.4",
    stats: [
      { v: "20ms", l: "متوسط التأخير" },
      { v: "نقرة", l: "اتصال" },
      { v: "0", l: "سجلات محفوظة" },
      { v: "+40", l: "موقع" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "نقرة واحدة", "بدون سجلات", "مشفّر", "بدون تتبع", "iOS أصلي", "خادم خاص"],
  how: {
    tag: "/ كيف يعمل", titleA: "الطريق المختصر", titleB: "إلى الحرية الحقيقية",
    intro: "خطوتان فقط. لا متاعب إعداد. لا حسابات ولا بريد إلكتروني.",
    step: "خطوة",
    steps: [
      { n: "01", title: "احصل على الإعدادات", body: "احصل على رابط VLESS أو XRAY-CORE أو WireGuard من أي مزوّد." },
      { n: "02", title: "الصق واتصل", body: "افتح wharp والصق الرابط. نقرة واحدة وأنت مشفّر." },
    ],
  },
  why: {
    tag: "/ لماذا wharp", titleA: "سرعة مشفّرة", titleB: "تشعر بها.",
    items: [
      { title: "اتصال بنقرة", body: "من الهاتف المقفل إلى التشفير الكامل في أقل من ثانية." },
      { title: "XRAY-CORE + Reality", body: "إخفاء عصري ينجو حتى في أصرم الشبكات." },
      { title: "سرعة WireGuard", body: "مبني على أسرع بروتوكول VPN." },
      { title: "بدون سجلات", body: "لا نرى ما تفعله." },
      { title: "خادمك الخاص", body: "متوافق مع أي إعدادات قياسية." },
      { title: "iOS أصلي", body: "مبني من الصفر لـ Apple Silicon." },
    ],
  },
  faq: {
    tag: "/ الأسئلة", titleA: "أسئلة,", titleB: "إجابات.",
    items: [
      { q: "هل هو آمن فعلاً؟", a: "نعم. يستخدم wharp معايير تشفير حديثة." },
      { q: "هل يمكنني استخدام خادمي؟", a: "بالطبع. يعمل مع أي إعدادات قياسية." },
      { q: "أين أحصل على مفتاح؟", a: "أي مزوّد يدعم XRAY-CORE أو WireGuard." },
      { q: "هل تسجّلون شيئاً؟", a: "لا. لا سجلات حركة مرور أو اتصال." },
      { q: "كم التكلفة؟", a: "التطبيق مجاني." },
    ],
  },
  cta: { tag: "/ نقرة إلى الحرية", titleA: "جاهز عندما", titleB: "تكون أنت.", primary: "حمّل لـ iOS", secondary: "احصل على المفتاح ←" },
  footer: { rights: "© 2026 wharp. جميع الحقوق محفوظة.", privacy: "الخصوصية", terms: "الشروط", support: "الدعم" },
  meta: { title: "wharp — طوّر شبكتك.", description: "wharp عميل VLESS بسيط ومتطور." },
};

const tr: Dict = {
  nav: { why: "Neden biz", how: "Nasıl çalışır", faq: "SSS", download: "İndir" },
  hero: {
    badge: "VLESS · XRAY-CORE · WireGuard",
    titleA: "Ağını", titleB: "yükselt",
    sub: "Modern bir VLESS istemcisi. Tek dokunuşla herhangi bir sunucuya bağlan — hızlı, şifreli, kayıt yok.",
    ctaPrimary: "iOS için indir", ctaSecondary: "Nasıl çalışır", version: "v2.4",
    stats: [
      { v: "20ms", l: "Ort. gecikme" },
      { v: "1 dokunuş", l: "Bağlantı" },
      { v: "0", l: "Kayıt" },
      { v: "40+", l: "Konum" },
    ],
  },
  marquee: ["VLESS", "XRAY-CORE", "WireGuard", "Reality", "1 dokunuş", "Kayıt yok", "Şifreli", "Takip yok", "Yerli iOS", "Kendin barındır"],
  how: {
    tag: "/ nasıl çalışır", titleA: "Gerçek özgürlüğe", titleB: "kısayol",
    intro: "İki adım. Konfigürasyon dramı yok. Hesap, e-posta, telemetri yok.",
    step: "Adım",
    steps: [
      { n: "01", title: "Yapılandırmanı al", body: "Herhangi bir sağlayıcıdan VLESS, XRAY-CORE veya WireGuard bağlantısı al." },
      { n: "02", title: "Yapıştır ve bağlan", body: "wharp'ı aç, bağlantıyı yapıştır. Tek dokunuş ve şifrelisin." },
    ],
  },
  why: {
    tag: "/ neden wharp", titleA: "Hissedebileceğin", titleB: "şifreli hız.",
    items: [
      { title: "1 dokunuşla bağlan", body: "Kilitli telefondan tam şifrelemeye saniyenin altında." },
      { title: "XRAY-CORE + Reality", body: "En sıkı ağlarda bile hayatta kalan modern gizleme." },
      { title: "WireGuard hızı", body: "En hızlı VPN protokolü üzerine inşa edildi." },
      { title: "Sıfır kayıt", body: "Ne yaptığını görmüyoruz." },
      { title: "Kendi sunucun", body: "Herhangi bir standart yapılandırmayla uyumlu." },
      { title: "Yerli iOS", body: "Apple Silicon için sıfırdan yapıldı." },
    ],
  },
  faq: {
    tag: "/ sss", titleA: "Sorular,", titleB: "cevaplar.",
    items: [
      { q: "Gerçekten güvenli mi?", a: "Evet. wharp modern şifreleme standartlarını kullanır." },
      { q: "Kendi sunucumu kullanabilir miyim?", a: "Tabii. Herhangi bir standart yapılandırmayla çalışır." },
      { q: "Yapılandırma anahtarını nereden alırım?", a: "XRAY-CORE veya WireGuard destekleyen herhangi bir sağlayıcı." },
      { q: "Bir şey logluyor musunuz?", a: "Hayır. Trafik veya bağlantı kaydı yok." },
      { q: "Ne kadar?", a: "Uygulama ücretsiz." },
    ],
  },
  cta: { tag: "/ özgürlüğe tek dokunuş", titleA: "Hazır olduğunda", titleB: "başla.", primary: "iOS için indir", secondary: "Anahtar al →" },
  footer: { rights: "© 2026 wharp. Tüm hakları saklıdır.", privacy: "Gizlilik", terms: "Şartlar", support: "Destek" },
  meta: { title: "wharp — Ağını yükselt.", description: "wharp minimalist bir VLESS istemcisidir." },
};

export const DICTS: Record<Locale, Dict> = { en, ru, es, de, fr, pt, zh, ja, ko, hi, ar, tr };

export function resolveLocale(input: string | undefined): Locale {
  if (!input) return DEFAULT_LOCALE;
  return (LOCALES as readonly string[]).includes(input) ? (input as Locale) : DEFAULT_LOCALE;
}

export function localePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
}
