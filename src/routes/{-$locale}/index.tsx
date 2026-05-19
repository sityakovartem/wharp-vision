import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Hero } from "@/components/wharp/Hero";
import { Marquee } from "@/components/wharp/Marquee";
import { HowItWorks } from "@/components/wharp/HowItWorks";
import { WhyUs } from "@/components/wharp/WhyUs";
import { Trial } from "@/components/wharp/Trial";
import { Servers } from "@/components/wharp/Servers";
import { Faq } from "@/components/wharp/Faq";
import { Cta } from "@/components/wharp/Cta";
import { Footer } from "@/components/wharp/Footer";
import { DICTS, DEFAULT_LOCALE, resolveLocale } from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/")({
  component: Index,
  head: ({ params }) => {
    const locale = resolveLocale(params.locale);
    const d = DICTS[locale];
    return {
      meta: [
        { title: d.meta.title },
        { name: "description", content: d.meta.description },
        { property: "og:title", content: d.meta.title },
        { property: "og:description", content: d.meta.description },
        { property: "og:locale", content: locale },
      ],
      links: [{ rel: "canonical", href: locale === DEFAULT_LOCALE ? "/" : `/${locale}` }],
    };
  },
});

function Index() {
  const { locale: raw } = Route.useParams();
  const locale = resolveLocale(raw);
  const d = DICTS[locale];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav d={d} locale={locale} />
      <main>
        <Hero d={d} locale={locale} />
        <HowItWorks d={d} />
        <Marquee d={d} />
        <WhyUs d={d} />
        <Trial d={d} locale={locale} />
        <Servers d={d} />
        <Faq d={d} />
        <Cta d={d} locale={locale} />
      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
