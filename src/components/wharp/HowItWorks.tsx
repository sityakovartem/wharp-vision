import phoneMockup from "@/assets/wharp-phone-mockup.webp";
import step1 from "@/assets/wharp-step-1.webp";
import type { Dict } from "@/lib/i18n";

const images = [step1, phoneMockup];

export function HowItWorks({ d }: { d: Dict }) {
  return (
    <section id="how" className="relative py-20 md:py-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">

        <div className="mb-12 max-w-3xl md:mb-20">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">{d.how.tag}</div>
          <h2 className="text-display mt-5 text-5xl uppercase leading-[0.95] sm:text-6xl md:text-8xl">
            {d.how.titleA}
            <br />
            <span className="text-primary">{d.how.titleB}</span>
          </h2>
          <p className="mt-6 text-base text-muted-foreground sm:text-lg md:text-xl">{d.how.intro}</p>
        </div>


        <div className="grid gap-8 md:grid-cols-2">
          {d.how.steps.map((s, i) => (
            <article
              key={s.n}
              className="relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface"
            >
              <div className="relative flex h-[420px] items-center justify-center overflow-hidden bg-gradient-to-b from-surface-elevated via-surface to-background p-4 sm:h-[520px] sm:p-6 md:h-[680px] md:p-8">
                <div className="absolute inset-x-0 top-1/3 h-80 bg-primary/25 blur-[140px]" />
                <div className="absolute left-4 top-4 z-10 flex items-center gap-2 sm:left-6 sm:top-6 sm:gap-3">
                  <span className="text-display text-4xl text-primary sm:text-5xl md:text-6xl">{s.n}</span>
                  <span className="rounded-full border border-border bg-background/80 px-3 py-1 text-mono text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur">
                    {d.how.step}
                  </span>
                </div>
                <img
                  src={images[i]}
                  alt={s.title}
                  loading="lazy"
                  decoding="async"
                  width={800}
                  height={1577}
                  className="pointer-events-none relative max-h-full w-auto select-none object-contain"
                />
              </div>

              <div className="p-6 sm:p-8 md:p-10">
                <h3 className="text-display text-3xl sm:text-4xl md:text-5xl">{s.title}</h3>
                <p className="mt-4 max-w-md text-base text-muted-foreground md:text-lg">{s.body}</p>
              </div>

            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
