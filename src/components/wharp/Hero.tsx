import wave from "@/assets/wave-ribbon.jpg";

import appStoreBadge from "@/assets/app-store-badge.svg";
import appStoreBadgeRu from "@/assets/app-store-badge-ru.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import googlePlayBadgeRu from "@/assets/google-play-badge-ru.svg";
import type { Dict, Locale } from "@/lib/i18n";
import { APP_STORE_URL, notifyAndroidSoon } from "@/lib/download";


export function Hero({ d, locale }: { d: Dict; locale: Locale }) {
  const isRu = locale === "ru";
  return (
    <section className="relative isolate pt-24 pb-16 md:pt-32 md:pb-24">
      <div className="absolute inset-0 -z-20 bg-grid mask-fade-y opacity-60" />
      <div className="absolute left-1/2 top-1/3 -z-20 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/20 blur-[160px]" />

      <div className="pointer-events-none absolute inset-x-0 top-[58%] md:top-[32%] -z-10 overflow-hidden [mask-image:radial-gradient(ellipse_70%_60%_at_center,black_45%,transparent_85%)]">
        <img
          src={wave}
          alt=""
          className="block w-[180%] max-w-none -translate-x-[22%] md:w-screen md:translate-x-0"
          width={1920}
          height={1080}
          loading="lazy"
          decoding="async"
          fetchPriority="low"
        />
      </div>

      <div className="relative mx-auto max-w-[1600px] px-4 sm:px-6">
        <div className="mb-8 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-5 py-2 text-sm text-muted-foreground backdrop-blur md:text-base">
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
            href={APP_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex transition-transform hover:scale-[1.03]"
            aria-label={d.hero.ctaPrimary}
          >
            <img
              src={isRu ? appStoreBadgeRu : appStoreBadge}
              alt={d.hero.ctaPrimary}
              className="h-12 w-auto"
            />
          </a>
          <button
            type="button"
            onClick={() => notifyAndroidSoon(locale)}
            className="inline-flex transition-transform hover:scale-[1.03]"
            aria-label="Google Play"
          >
            <img src={isRu ? googlePlayBadgeRu : googlePlayBadge} alt="Google Play" className="h-12 w-auto" />
          </button>
        </div>


        <div aria-hidden className="h-[10rem] md:h-[min(34rem,42vw)]" />
      </div>
    </section>

  );
}
