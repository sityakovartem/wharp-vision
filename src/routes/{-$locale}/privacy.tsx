import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Footer } from "@/components/wharp/Footer";
import { DICTS, DEFAULT_LOCALE, resolveLocale } from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/privacy")({
  component: PrivacyPage,
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const d = DICTS[locale];
    const title = `${d.footer.privacy} — wharp`;
    const isRu = locale === "ru";
    const description = isRu
      ? "Политика конфиденциальности wharp: мы не собираем личные данные, не пишем логи трафика и не используем трекинговые cookies. Никаких аккаунтов и сливов."
      : "wharp privacy policy: no personal data, no traffic logs, no tracking cookies, no accounts. Nothing stored means nothing to leak.";
    const path = locale === DEFAULT_LOCALE ? "/privacy" : `/${locale}/privacy`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `https://wharp.pro${path}` },
      ],
      links: [
        { rel: "canonical", href: `https://wharp.pro${path}` },
      ],
    };
  },
});

function PrivacyPage() {
  const { locale: raw } = Route.useParams();
  const locale = resolveLocale(raw);
  const d = DICTS[locale];
  const isRu = locale === "ru";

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
            {isRu ? (
              <>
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
              </>
            ) : (
              <>
                <p>
                  At wharp we take your privacy as seriously as our own. This app
                  exists to give you freedom on the network — and freedom is
                  impossible without privacy.
                </p>
                <h2 className="text-display text-2xl text-foreground">What we collect</h2>
                <p>
                  Nothing. wharp has no signup, no account, no email, no phone
                  number. We do not collect names, IP addresses, browsing history,
                  or any other data that could identify you.
                </p>
                <h2 className="text-display text-2xl text-foreground">Traffic logs</h2>
                <p>
                  We do not keep traffic logs. We do not know which sites you open,
                  which apps you use, or how much data you transfer. Nothing stored
                  means nothing to leak.
                </p>
                <h2 className="text-display text-2xl text-foreground">Cookies and analytics</h2>
                <p>
                  The wharp website does not use tracking cookies or third-party
                  analytics that share your data with anyone.
                </p>
                <h2 className="text-display text-2xl text-foreground">Contact</h2>
                <p>
                  Privacy questions? Reach out through the support section. We
                  reply personally, no canned templates.
                </p>
                <p className="text-sm">Last updated: May 18, 2026.</p>
              </>
            )}
          </div>
        </article>
      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
