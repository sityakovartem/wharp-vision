import phoneConnected from "@/assets/wharp-phone-connected.png";
import phoneHero from "@/assets/wharp-phone-hero.png";
import type { Dict } from "@/lib/i18n";

const images = [phoneHero, phoneConnected];

export function HowItWorks({ d }: { d: Dict }) {
  return (
    <section id="how" className="relative py-32">
      <div className="mx-auto max-w-[1600px] px-6">
        <div className="mb-16 flex items-end justify-between gap-8">
          <div>
            <div className="text-mono text-xs uppercase tracking-widest text-primary">{d.how.tag}</div>
            <h2 className="text-display mt-4 text-5xl uppercase md:text-7xl">
              {d.how.titleA}
              <br />
              {d.how.titleB}
            </h2>
          </div>
          <p className="hidden max-w-sm text-base text-muted-foreground md:block md:text-lg">{d.how.intro}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {d.how.steps.map((s, i) => (
            <article
              key={s.n}
              className="relative overflow-hidden rounded-3xl border border-border bg-surface p-8"
            >
              <div className="flex items-start justify-between">
                <span className="text-mono text-xs text-muted-foreground">{s.n}</span>
                <span className="rounded-full border border-border bg-background px-3 py-1 text-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {d.how.step}
                </span>
              </div>

              <h3 className="text-display mt-4 text-3xl">{s.title}</h3>
              <p className="mt-3 max-w-md text-base text-muted-foreground md:text-lg">{s.body}</p>

              <div className="relative mt-8 flex h-80 items-end justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-surface-elevated to-background">
                <div className="absolute inset-x-0 top-1/3 h-40 bg-primary/10 blur-3xl" />
                <img
                  src={images[i]}
                  alt={s.title}
                  loading="lazy"
                  className="relative h-[110%] w-auto rounded-2xl"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
