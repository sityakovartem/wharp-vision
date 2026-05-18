const features = [
  {
    title: "One-tap connect",
    body: "From locked phone to fully encrypted in under a second. No menus.",
    glyph: "◉",
  },
  {
    title: "XRAY-CORE + Reality",
    body: "Modern obfuscation that survives even the strictest networks.",
    glyph: "△",
  },
  {
    title: "WireGuard speed",
    body: "Built on the fastest VPN protocol in production today.",
    glyph: "→",
  },
  {
    title: "Zero logs",
    body: "We don't see what you do. Nothing to store, nothing to leak.",
    glyph: "○",
  },
  {
    title: "Bring your own server",
    body: "Compatible with any standard config. You stay in control.",
    glyph: "⌘",
  },
  {
    title: "Native iOS",
    body: "Built from scratch for Apple Silicon. Smooth at 120Hz.",
    glyph: "◆",
  },
];

export function WhyUs() {
  return (
    <section id="why" className="relative py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-16 max-w-2xl">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">
            / why wharp
          </div>
          <h2 className="text-display mt-4 text-5xl uppercase md:text-7xl">
            Encrypted speed
            <br />
            you can <span className="text-primary">feel</span>.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative bg-background p-8 transition-colors hover:bg-surface"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-xl text-primary transition-colors group-hover:border-primary/40">
                {f.glyph}
              </div>
              <h3 className="text-display mt-6 text-2xl">{f.title}</h3>
              <p className="mt-3 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
