import { Link, useParams } from "@tanstack/react-router";
import logo from "@/assets/wharp-logo.svg";
import { LOCALES, LOCALE_LABELS, LOCALE_FULL, LOCALE_FLAGS, resolveLocale, type Dict, type Locale } from "@/lib/i18n";
import { useState, useEffect, useRef } from "react";

const sectionLinks = (d: Dict) => [
  { href: "#why", label: d.nav.why },
  { href: "#how", label: d.nav.how },
  { href: "#faq", label: d.nav.faq },
];

function localeTo(loc: Locale): "/" | "/$locale" {
  return loc === "en" ? "/" : "/$locale";
}

export function Nav({ d, locale }: { d: Dict; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full border border-border bg-background/60 px-5 py-2.5 backdrop-blur-xl">
        <Link
          to={localeTo(locale)}
          params={locale === "en" ? undefined : { locale }}
          className="flex items-center gap-2"
        >
          <img src={logo} alt="wharp" className="h-10 w-auto md:h-12" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {sectionLinks(d).map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* Language picker */}
          <div ref={ref} className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur transition-colors hover:bg-surface-elevated hover:text-foreground"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
              </svg>
              <span className="text-mono font-medium">{LOCALE_LABELS[locale]}</span>
              <span className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
            </button>
            {open && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 min-w-[140px] overflow-hidden rounded-2xl border border-border bg-popover p-1 shadow-2xl backdrop-blur-xl"
              >
                {LOCALES.map((l) => {
                  const active = l === locale;
                  return (
                    <Link
                      key={l}
                      to={localeTo(l)}
                      params={l === "en" ? undefined : { locale: l }}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-surface"
                      }`}
                    >
                      <span>
                        {l === "en" && "English"}
                        {l === "ru" && "Русский"}
                        {l === "es" && "Español"}
                        {l === "de" && "Deutsch"}
                      </span>
                      <span className="text-mono text-xs opacity-60">{LOCALE_LABELS[l]}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <a
            href="#download"
            className="group hidden items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground transition-all hover:glow-primary-sm sm:flex"
          >
            {d.nav.download}
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </a>
        </div>
      </div>
    </header>
  );
}

export function useNavLocale(): Locale {
  const params = useParams({ strict: false }) as { locale?: string };
  return resolveLocale(params.locale);
}
