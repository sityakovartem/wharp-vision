import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Footer } from "@/components/wharp/Footer";
import { DICTS, DEFAULT_LOCALE } from "@/lib/i18n";

const locale = DEFAULT_LOCALE;
const d = DICTS[locale];

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => {
    const title = `${d.footer.terms} — wharp`;
    const description =
      "Условия использования wharp: что такое сервис, допустимое использование, тестовый доступ, оплата и гарантии. Простым языком, без юридического тумана.";
    const path = "/terms";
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

function TermsPage() {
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
              интернете случаются сбои — провайдеры, перебои, погода на
              Марсе. Мы не можем гарантировать 100% аптайм.
            </p>
            <h2 className="text-display text-2xl text-foreground">Изменения</h2>
            <p>
              Мы можем обновлять эти условия. Если изменения будут
              существенными — сообщим в приложении.
            </p>
            <p className="text-sm">Последнее обновление: 18 мая 2026.</p>
          </div>
        </article>
      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
