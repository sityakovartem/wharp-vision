import appStoreBadge from "@/assets/app-store-badge.svg";
import appStoreBadgeRu from "@/assets/app-store-badge-ru.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import googlePlayBadgeRu from "@/assets/google-play-badge-ru.svg";
import type { Dict, Locale } from "@/lib/i18n";
import { APP_STORE_URL, notifyAndroidSoon } from "@/lib/download";


export function Cta({ d, locale }: { d: Dict; locale: Locale }) {
  const isRu = locale === "ru";
  return (
    <section id="download" className="relative py-20 md:py-32">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 sm:rounded-[2rem] sm:p-10 md:p-20">
          <div className="absolute -right-20 -top-20 h-[400px] w-[400px] rounded-full bg-primary/40 blur-[140px]" />
          <div className="absolute -left-10 bottom-0 h-[300px] w-[300px] rounded-full bg-primary/20 blur-[140px]" />

          <div className="relative">
            <div className="text-mono text-xs uppercase tracking-widest text-primary">{d.cta.tag}</div>
            <h2 className="text-display mt-6 text-4xl uppercase sm:text-5xl md:text-8xl">
              {d.cta.titleA}
              <br />
              {d.cta.titleB}
            </h2>


            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex transition-transform hover:scale-[1.03]"
                aria-label={d.cta.primary}
              >
                <img
                  src={isRu ? appStoreBadgeRu : appStoreBadge}
                  alt={d.cta.primary}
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
      </div>
    </section>
  );
}
