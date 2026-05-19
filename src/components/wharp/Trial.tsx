import mockup from "@/assets/test-access-mockup.webp";
import appStoreBadge from "@/assets/app-store-badge.svg";
import appStoreBadgeRu from "@/assets/app-store-badge-ru.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import googlePlayBadgeRu from "@/assets/google-play-badge-ru.svg";
import type { Dict, Locale } from "@/lib/i18n";
import { APP_STORE_URL, notifyAndroidSoon } from "@/lib/download";


export function Trial({ d, locale }: { d: Dict; locale: Locale }) {
  if (!d.trial) return null;
  const isRu = locale === "ru";
  return (
    <section className="relative isolate overflow-hidden py-16 md:py-24">
      <div className="absolute left-1/2 top-1/2 -z-10 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-[140px]" />

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-2 md:gap-16">

        <div className="flex justify-center md:justify-end">
          <img
            src={mockup}
            alt={d.trial.titleA}
            className="w-full max-w-[380px] drop-shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
            loading="lazy"
            decoding="async"
            width={800}
            height={1577}
          />
        </div>

        <div className="flex flex-col items-start">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs uppercase tracking-wider text-muted-foreground backdrop-blur">
            {d.trial.tag}
          </span>

          <h2 className="text-display text-[clamp(2.25rem,5vw,4.5rem)] uppercase leading-[0.95]">
            {d.trial.titleA}
            <br />
            <span className="text-primary">{d.trial.titleB}</span>
          </h2>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground md:text-xl">
            {d.trial.body}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={APP_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex transition-transform hover:scale-[1.03]"
              aria-label={d.trial.ctaPrimary}
            >
              <img
                src={isRu ? appStoreBadgeRu : appStoreBadge}
                alt="App Store"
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
        </div>
      </div>
    </section>
  );
}
