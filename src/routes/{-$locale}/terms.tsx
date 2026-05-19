import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Footer } from "@/components/wharp/Footer";
import { DICTS, DEFAULT_LOCALE, resolveLocale } from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/terms")({
  component: TermsPage,
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const d = DICTS[locale];
    const title = `${d.footer.terms} — wharp`;
    const isRu = locale === "ru";
    const description = isRu
      ? "Условия использования wharp: что такое сервис, допустимое использование, тестовый доступ, оплата и гарантии. Простым языком, без юридического тумана."
      : "wharp terms of service: what the app is, acceptable use, trial access, payments, and warranty. Written in plain language, no legalese.";
    const path = locale === DEFAULT_LOCALE ? "/terms" : `/${locale}/terms`;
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

function TermsPage() {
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
            / {d.footer.terms.toLowerCase()}
          </div>
          <h1 className="text-display mt-5 text-4xl uppercase sm:text-5xl md:text-7xl">

            {d.footer.terms}
          </h1>

          <div className="mt-12 space-y-8 text-lg leading-relaxed text-muted-foreground">
            {isRu ? (
              <>
                <p>
                  Используя приложение wharp, ты соглашаешься с этими условиями.
                  Мы постарались написать их человеческим языком — без юридического
                  тумана и мелкого шрифта.
                </p>
                <h2 className="text-display text-2xl text-foreground">Что такое wharp</h2>
                <p>
                  wharp — это клиентское приложение для подключения к интернету по
                  протоколу VLESS. Мы предоставляем сам инструмент. Как ты его
                  используешь — твоя ответственность.
                </p>
                <h2 className="text-display text-2xl text-foreground">Допустимое использование</h2>
                <p>
                  wharp нельзя использовать для совершения действий, нарушающих
                  закон твоей страны или причиняющих вред другим людям, серверам
                  или сетям. Всё остальное — пожалуйста.
                </p>
                <h2 className="text-display text-2xl text-foreground">Тестовый доступ и оплата</h2>
                <p>
                  Тестовый доступ выдаётся бесплатно прямо в приложении. После
                  истечения теста ты можешь оформить подписку — стоимость и
                  условия указаны внутри приложения. Никаких автосписаний без
                  твоего явного согласия.
                </p>
                <h2 className="text-display text-2xl text-foreground">Гарантии</h2>
                <p>
                  Мы делаем всё, чтобы сервис работал стабильно и быстро. Но в
                  интернете случаются сбои — провайдеры, блокировки, погода на
                  Марсе. Мы не можем гарантировать 100% аптайм.
                </p>
                <h2 className="text-display text-2xl text-foreground">Изменения</h2>
                <p>
                  Мы можем обновлять эти условия. Если изменения будут
                  существенными — сообщим в приложении.
                </p>
                <p className="text-sm">Последнее обновление: 18 мая 2026.</p>
              </>
            ) : (
              <>
                <p>
                  By using the wharp app you agree to these terms. We tried to
                  write them in plain language — no legalese, no fine print.
                </p>
                <h2 className="text-display text-2xl text-foreground">What wharp is</h2>
                <p>
                  wharp is a client app for connecting to the internet over the
                  VLESS protocol. We provide the tool. How you use it is your
                  responsibility.
                </p>
                <h2 className="text-display text-2xl text-foreground">Acceptable use</h2>
                <p>
                  Do not use wharp for anything that breaks the law in your
                  country or harms other people, servers, or networks. Everything
                  else is fair game.
                </p>
                <h2 className="text-display text-2xl text-foreground">Trial and payments</h2>
                <p>
                  Trial access is free, granted inside the app. After it expires
                  you can subscribe — pricing and terms are shown inside the app.
                  No silent auto-charges without your explicit consent.
                </p>
                <h2 className="text-display text-2xl text-foreground">Warranty</h2>
                <p>
                  We do everything to keep the service stable and fast. But the
                  internet has bad days — ISPs, blocks, weather on Mars. We
                  cannot guarantee 100% uptime.
                </p>
                <h2 className="text-display text-2xl text-foreground">Changes</h2>
                <p>
                  We may update these terms. If changes are significant we will
                  let you know inside the app.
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
