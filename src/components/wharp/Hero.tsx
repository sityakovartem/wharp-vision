import wave from "@/assets/wave-ribbon.jpg";
import phone from "@/assets/wharp-phone-hero.png";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden pt-32 pb-24">
      {/* Background grid */}
      <div className="absolute inset-0 -z-10 bg-grid mask-fade-y opacity-60" />

      {/* Ambient glow */}
      <div className="absolute left-1/2 top-1/3 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/20 blur-[160px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        {/* Section label */}
        <div className="mb-8 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            VLESS · XRAY-CORE · WireGuard
          </span>
        </div>

        <h1 className="text-display text-center text-[clamp(3rem,10vw,9rem)] uppercase">
          Upgrade your
          <br />
          <span className="text-primary">network</span>
        </h1>

        <p className="mx-auto mt-8 max-w-xl text-balance text-center text-base text-muted-foreground md:text-lg">
          A modern VLESS client. Connect to any server in one tap —
          fast, encrypted, no logs, no compromises.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#download"
            className="group inline-flex items-center gap-3 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all hover:glow-primary"
          >
            Download for iOS
            <span className="text-mono text-xs opacity-60">v2.4</span>
          </a>
          <a
            href="#how"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/50 px-6 py-3 text-sm text-foreground backdrop-blur transition-colors hover:bg-surface-elevated"
          >
            How it works
          </a>
        </div>

        {/* Hero showcase: phone + ribbon */}
        <div className="relative mt-20">
          <img
            src={wave}
            alt=""
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[140%] max-w-none -translate-x-1/2 -translate-y-1/2 mask-fade-x opacity-90"
            width={1920}
            height={1080}
            loading="eager"
          />
          <div className="flex justify-center">
            <div className="relative animate-float-y">
              <div className="absolute inset-0 -z-10 rounded-[3rem] bg-primary/30 blur-3xl" />
              <img
                src={phone}
                alt="wharp app on iPhone"
                className="relative h-auto w-[280px] md:w-[320px]"
                width={320}
                height={690}
              />
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
          {[
            { v: "20ms", l: "Avg. latency" },
            { v: "1-tap", l: "Connection" },
            { v: "0", l: "Logs stored" },
            { v: "40+", l: "Locations" },
          ].map((s) => (
            <div key={s.l} className="bg-background px-6 py-6">
              <div className="text-display text-3xl text-foreground md:text-4xl">{s.v}</div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
