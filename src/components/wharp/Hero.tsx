import wave from "@/assets/wave-ribbon.jpg";

import appStoreBadge from "@/assets/app-store-badge.svg";
import appStoreBadgeRu from "@/assets/app-store-badge-ru.svg";
import googlePlayBadgeRu from "@/assets/google-play-badge-ru.svg";
import type { Dict, Locale } from "@/lib/i18n";

export function Hero({ d, locale }: { d: Dict; locale: Locale }) {
  const isRu = locale === "ru";
  return (
    <section className="relative isolate overflow-hidden pt-32 pb-24">
      <div className="absolute inset-0 -z-20 bg-grid mask-fade-y opacity-60" />
      <div className="absolute left-1/2 top-1/3 -z-20 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/20 blur-[160px]" />

      <div className="pointer-events-none absolute inset-x-0 top-[56%] -z-10 overflow-hidden">
        <div className="mx-auto flex w-[min(1080px,88vw)] justify-center">
          <div className="relative w-full animate-wave-chaos">
            <img
              src={wave}
              alt=""
              className="w-full max-w-none animate-wave-surface [mask-image:radial-gradient(ellipse_at_center,black_34%,transparent_74%)]"
              width={1920}
              height={1080}
              loading="eager"
            />
            <img
              src={wave}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full max-w-none animate-wave-aura opacity-35 mix-blend-screen blur-[18px] [mask-image:radial-gradient(ellipse_at_center,black_34%,transparent_74%)]"
              width={1920}
              height={1080}
              loading="eager"
            />
          </div>
        </div>
      </div>

      <div className="relative mx-auto max-w-[1600px] px-6">
        <div className="mb-8 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            {d.hero.badge}
          </span>
        </div>

        <h1 className="text-display text-center text-[clamp(3rem,10vw,9rem)] uppercase">
          {d.hero.titleA}
          <br />
          <span className="text-primary">{d.hero.titleB}</span>
        </h1>

        <p className="mx-auto mt-8 max-w-2xl text-balance text-center text-lg text-muted-foreground md:text-xl">
          {d.hero.sub}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#download"
            className="inline-flex transition-transform hover:scale-[1.03]"
            aria-label={d.hero.ctaPrimary}
          >
            <img
              src={isRu ? appStoreBadgeRu : appStoreBadge}
              alt={d.hero.ctaPrimary}
              className="h-12 w-auto"
            />
          </a>
          {isRu && (
            <a
              href="#download"
              className="inline-flex transition-transform hover:scale-[1.03]"
              aria-label="Google Play"
            >
              <img src={googlePlayBadgeRu} alt="Google Play" className="h-12 w-auto" />
            </a>
          )}
        </div>

        <div className="mt-24 md:mt-32" />

        <div className="mt-16 grid grid-cols-2 gap-8 md:grid-cols-4">
          {d.hero.stats.map((s) => (
            <div key={s.l} className="px-2 py-2 text-center md:text-left">
              <div className="text-display text-3xl text-foreground md:text-4xl">{s.v}</div>
              <div className="mt-1 text-sm uppercase tracking-wider text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
