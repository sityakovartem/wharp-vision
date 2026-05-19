import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Footer } from "@/components/wharp/Footer";
import { DICTS, DEFAULT_LOCALE } from "@/lib/i18n";

const locale = DEFAULT_LOCALE;
const d = DICTS[locale];

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => {
    const title = `${d.footer.privacy} — wharp`;
    const description =
      "Политика конфиденциальности wharp: мы не собираем личные данные, не пишем логи трафика и не используем трекинговые cookies. Никаких аккаунтов и сливов.";
    const path = "/privacy";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `https://wharp.pro${path}` },
      ],
      links: [{ rel: "canonical", href: `https://wharp.pro${path}` }],
    };
  },
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav d={d} locale={locale} />
      <main className="pt-24 pb-16 sm:pt-32 sm:pb-24">
        <article className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">
            / {d.footer.privacy.toLowerCase()}
          </div>
          <h1 className="text-display mt-5 text-4xl uppercase sm:text-5xl md:text-7xl">
            {d.footer.privacy}
          </h1>

          <div className="mt-12 space-y-8 text-lg leading-relaxed text-muted-foreground">
            <p>
              Мы в wharp относимся к твоей приватности так же серьёзно, как к
              собственной. Это приложение создано, чтобы давать тебе свободу в
              сети — а свобода невозможна без приватности.
            </p>
            <h2 className="text-display text-2xl text-foreground">Что мы собираем</h2>
            <p>
              Ничего. У wharp нет регистрации, нет аккаунта, нет email, нет
              привязки к номеру телефона. Мы не собираем имя, IP-адрес, историю
              посещений и любые другие данные, по которым тебя можно
              идентифицировать.
            </p>
            <h2 className="text-display text-2xl text-foreground">Логи трафика</h2>
            <p>
              Мы не пишем логи трафика. Мы не знаем какие сайты ты открываешь,
              какие приложения используешь и сколько данных передаёшь. Хранить
              нечего — значит, и сливать нечего.
            </p>
            <h2 className="text-display text-2xl text-foreground">Cookies и аналитика</h2>
            <p>
              Сайт wharp не использует трекинговые cookies и сторонние системы
              аналитики, которые передают твои данные третьим лицам.
            </p>
            <h2 className="text-display text-2xl text-foreground">Связь с нами</h2>
            <p>
              Если у тебя есть вопросы по конфиденциальности — напиши в раздел
              поддержки. Мы ответим лично, без шаблонных писем.
            </p>
            <p className="text-sm">Последнее обновление: 18 мая 2026.</p>
          </div>
        </article>
      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
