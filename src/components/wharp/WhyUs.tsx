import type { Dict } from "@/lib/i18n";

const glyphs = ["◉", "△", "→", "○", "⌘", "◆"];

export function WhyUs({ d }: { d: Dict }) {
  return (
    <section id="why" className="relative py-20 md:py-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
        <div className="mb-12 max-w-2xl md:mb-16">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">{d.why.tag}</div>
          <h2 className="text-display mt-4 text-4xl uppercase sm:text-5xl md:text-7xl">
            {d.why.titleA}
            <br />
            <span className="text-primary">{d.why.titleB}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {d.why.items.map((f, i) => (
            <div key={f.title} className="group relative bg-background p-6 transition-colors hover:bg-surface sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-xl text-primary transition-colors group-hover:border-primary/40">
                {glyphs[i % glyphs.length]}
              </div>
              <h3 className="text-display mt-6 text-2xl">{f.title}</h3>
              <p className="mt-3 text-base text-muted-foreground md:text-lg">{f.body}</p>
            </div>
          ))}

        </div>
      </div>
    </section>
  );
}
