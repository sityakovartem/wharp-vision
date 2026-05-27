import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Hero } from "@/components/wharp/Hero";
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
    const path = locale === DEFAULT_LOCALE ? "/" : `/${locale}`;
    const url = `https://wharp.pro${path}`;
    return {
      meta: [
        { title: d.meta.title },
        { name: "description", content: d.meta.description },
        { property: "og:title", content: d.meta.title },
        { property: "og:description", content: d.meta.description },
        { property: "og:locale", content: locale },
        { property: "og:url", content: url },
        { property: "og:image", content: "https://wharp.pro/og-image.jpg" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: "wharp — быстрый интернет на смартфоне" },
        { name: "twitter:image", content: "https://wharp.pro/og-image.jpg" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: d.faq.items.map((item) => ({
              "@type": "Question",
              name: item.q,
              acceptedAnswer: { "@type": "Answer", text: item.a },
            })),
          }),
        },
      ],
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
        <Trial d={d} locale={locale} />
        <Servers d={d} />
        <WhyUs d={d} />
        <Cta d={d} locale={locale} />
        <Faq d={d} />

      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
