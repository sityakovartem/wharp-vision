import { Link, useParams } from "@tanstack/react-router";
import logo from "@/assets/wharp-logo.svg";
import appStoreBadge from "@/assets/app-store-badge.svg";
import appStoreBadgeRu from "@/assets/app-store-badge-ru.svg";
import googlePlayBadge from "@/assets/google-play-badge.svg";
import googlePlayBadgeRu from "@/assets/google-play-badge-ru.svg";
import { APP_STORE_URL, notifyAndroidSoon } from "@/lib/download";

import {
  LOCALES,
  LOCALE_LABELS,
  LOCALE_FULL,
  LOCALE_FLAG_CODES,
  DEFAULT_LOCALE,
  resolveLocale,
  type Dict,
  type Locale,
} from "@/lib/i18n";
import { useState, useEffect, useRef } from "react";


const sectionLinks = (d: Dict) => [
  { href: "#how", label: d.nav.how },
  { href: "#why", label: d.nav.why },
  { href: "#faq", label: d.nav.faq },
];

function localeTo(loc: Locale): "/" | "/$locale" {
  return loc === DEFAULT_LOCALE ? "/" : "/$locale";
}

function Flag({ code, className = "" }: { code: string; className?: string }) {
  return (
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      srcSet={`https://flagcdn.com/w80/${code}.png 2x`}
      width={20}
      height={15}
      alt=""
      loading="lazy"
      className={`inline-block h-[14px] w-[20px] rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.08)] ${className}`}
    />
  );
}

export function Nav({ d, locale }: { d: Dict; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isRu = locale === "ru";

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-4">
      <div className="mx-auto mt-3 flex max-w-[1600px] items-center justify-between rounded-full border border-border bg-background/60 px-3 py-2 backdrop-blur-xl sm:mt-4 sm:px-5">
        <Link
          to={localeTo(locale)}
          params={locale === DEFAULT_LOCALE ? undefined : { locale }}
          className="ml-1 flex items-center gap-2 sm:ml-2 md:ml-4"
        >
          <img src={logo} alt="wharp" className="h-7 w-auto md:h-8" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {sectionLinks(d).map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-5 py-2 text-base text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Language picker */}
          <div ref={ref} className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-3 py-2 text-sm text-muted-foreground backdrop-blur transition-colors hover:bg-surface-elevated hover:text-foreground sm:gap-2 sm:px-5 sm:text-base"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <Flag code={LOCALE_FLAG_CODES[locale]} />
              <span className="text-mono">{LOCALE_LABELS[locale]}</span>
              <span className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
            </button>
            {open && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 max-h-[60vh] min-w-[200px] overflow-y-auto rounded-2xl border border-border bg-popover p-1 shadow-2xl backdrop-blur-xl sm:min-w-[220px]"
              >
                {LOCALES.map((l) => {
                  const active = l === locale;
                  return (
                    <Link
                      key={l}
                      to={localeTo(l)}
                      params={l === DEFAULT_LOCALE ? undefined : { locale: l }}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-surface"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Flag code={LOCALE_FLAG_CODES[l]} />
                        <span>{LOCALE_FULL[l]}</span>
                      </span>
                      <span className="text-mono text-xs opacity-60">{LOCALE_LABELS[l]}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDownloadOpen(true)}
            className="group flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-all hover:glow-primary-sm sm:gap-2 sm:px-5 sm:text-base"
          >
            {d.nav.download}
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </button>
        </div>
      </div>


      {downloadOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-in fade-in-0"
          onClick={() => setDownloadOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-xl rounded-3xl border border-border bg-background p-6 shadow-2xl animate-in zoom-in-95 sm:p-10"
            onClick={(e) => e.stopPropagation()}

          >
            <button
              type="button"
              onClick={() => setDownloadOpen(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              ✕
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="flex items-center justify-center gap-3 text-2xl font-semibold tracking-tight sm:text-3xl md:text-4xl">
                <span>{isRu ? "Скачай" : "Download"}</span>
                <img src={logo} alt="wharp" className="h-7 w-auto sm:h-9 md:h-10" />
              </div>
              <p className="mt-4 text-sm text-muted-foreground sm:text-base md:text-lg">

                {isRu
                  ? "Приложение доступно на iOS и Android — выбери свою платформу."
                  : "The app is available on iOS and Android — pick your platform."}
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <a
                  href={APP_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex transition-transform hover:scale-[1.03]"
                  aria-label="App Store"
                >
                  <img
                    src={isRu ? appStoreBadgeRu : appStoreBadge}
                    alt="App Store"
                    className="h-12 w-auto sm:h-14"
                  />
                </a>
                <button
                  type="button"
                  onClick={() => notifyAndroidSoon(locale)}
                  className="inline-flex transition-transform hover:scale-[1.03]"
                  aria-label="Google Play"
                >
                  <img src={isRu ? googlePlayBadgeRu : googlePlayBadge} alt="Google Play" className="h-12 w-auto sm:h-14" />

                </button>

              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function useNavLocale(): Locale {
  const params = useParams({ strict: false }) as { locale?: string };
  return resolveLocale(params.locale);
}
