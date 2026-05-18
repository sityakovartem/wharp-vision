import phoneConnected from "@/assets/wharp-phone-connected.png";
import phoneHero from "@/assets/wharp-phone-hero.png";

const steps = [
  {
    n: "01",
    title: "Get your config",
    body: "Grab a VLESS, XRAY-CORE or WireGuard link from any provider — or run your own server.",
    img: phoneHero,
  },
  {
    n: "02",
    title: "Paste & connect",
    body: "Open wharp, paste the link or import from clipboard. One tap and you're encrypted.",
    img: phoneConnected,
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="relative py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-16 flex items-end justify-between gap-8">
          <div>
            <div className="text-mono text-xs uppercase tracking-widest text-primary">
              / how it works
            </div>
            <h2 className="text-display mt-4 text-5xl uppercase md:text-7xl">
              The shortcut
              <br />
              to true freedom
            </h2>
          </div>
          <p className="hidden max-w-xs text-sm text-muted-foreground md:block">
            Two steps. No configuration drama. No accounts, no email,
            no telemetry shipped back home.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {steps.map((s) => (
            <article
              key={s.n}
              className="group relative overflow-hidden rounded-3xl border border-border bg-surface p-8 transition-colors hover:bg-surface-elevated"
            >
              <div className="flex items-start justify-between">
                <span className="text-mono text-xs text-muted-foreground">{s.n}</span>
                <span className="rounded-full border border-border bg-background px-3 py-1 text-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Step
                </span>
              </div>

              <h3 className="text-display mt-4 text-3xl">{s.title}</h3>
              <p className="mt-3 max-w-sm text-sm text-muted-foreground">{s.body}</p>

              <div className="relative mt-8 flex h-80 items-end justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-surface-elevated to-background">
                <div className="absolute inset-x-0 top-1/3 h-40 bg-primary/10 blur-3xl" />
                <img
                  src={s.img}
                  alt={s.title}
                  loading="lazy"
                  className="relative h-[110%] w-auto translate-y-6 transition-transform duration-500 group-hover:translate-y-0"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
