import phoneConnected from "@/assets/wharp-phone-connected.png";
import phoneHero from "@/assets/wharp-phone-hero.png";
import type { Dict } from "@/lib/i18n";

const images = [phoneHero, phoneConnected];

export function HowItWorks({ d }: { d: Dict }) {
  return (
    <section id="how" className="relative py-32">
      <div className="mx-auto max-w-[1600px] px-6">
        <div className="mb-20 max-w-3xl">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">{d.how.tag}</div>
          <h2 className="text-display mt-5 text-6xl uppercase leading-[0.95] md:text-8xl">
            {d.how.titleA}
            <br />
            <span className="text-primary">{d.how.titleB}</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground md:text-xl">{d.how.intro}</p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {d.how.steps.map((s, i) => (
            <article
              key={s.n}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface"
            >
              <div className="relative flex h-[560px] items-end justify-center overflow-hidden bg-gradient-to-b from-surface-elevated via-surface to-background">
                <div className="absolute inset-x-0 top-1/4 h-72 bg-primary/20 blur-[120px]" />
                <div className="absolute left-6 top-6 z-10 flex items-center gap-3">
                  <span className="text-display text-5xl text-primary md:text-6xl">{s.n}</span>
                  <span className="rounded-full border border-border bg-background/80 px-3 py-1 text-mono text-[10px] uppercase tracking-widest text-muted-foreground backdrop-blur">
                    {d.how.step}
                  </span>
                </div>
                <img
                  src={images[i]}
                  alt={s.title}
                  loading="lazy"
                  className="relative h-[105%] w-auto translate-y-4 transition-transform duration-700 group-hover:translate-y-0"
                />
              </div>

              <div className="p-10">
                <h3 className="text-display text-4xl md:text-5xl">{s.title}</h3>
                <p className="mt-4 max-w-md text-base text-muted-foreground md:text-lg">{s.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
