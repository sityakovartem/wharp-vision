export function Cta() {
  return (
    <section id="download" className="relative py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-surface p-12 md:p-20">
          <div className="absolute -right-20 -top-20 h-[400px] w-[400px] rounded-full bg-primary/40 blur-[140px]" />
          <div className="absolute -left-10 bottom-0 h-[300px] w-[300px] rounded-full bg-primary/20 blur-[140px]" />

          <div className="relative">
            <div className="text-mono text-xs uppercase tracking-widest text-primary">
              / one tap to freedom
            </div>
            <h2 className="text-display mt-6 text-5xl uppercase md:text-8xl">
              Ready when
              <br />
              you are.
            </h2>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a
                href="#"
                className="inline-flex items-center gap-3 rounded-full bg-primary px-6 py-3.5 text-sm font-medium text-primary-foreground transition-all hover:glow-primary"
              >
                <span className="text-lg"></span>
                Download for iOS
              </a>
              <a
                href="#"
                className="inline-flex items-center gap-3 rounded-full border border-border bg-background px-6 py-3.5 text-sm text-foreground transition-colors hover:bg-surface-elevated"
              >
                Get a config key →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
