import { Link } from "@tanstack/react-router";
import logo from "@/assets/wharp-logo.svg";
import { DEFAULT_LOCALE, type Dict, type Locale } from "@/lib/i18n";

function localeTo(loc: Locale, path: "privacy" | "terms"): "/privacy" | "/terms" | "/$locale/privacy" | "/$locale/terms" {
  return loc === DEFAULT_LOCALE ? (`/${path}` as const) : (`/$locale/${path}` as const);
}

export function Footer({ d, locale }: { d: Dict; locale: Locale }) {
  const params = locale === DEFAULT_LOCALE ? undefined : { locale };
  return (
    <footer className="border-t border-border py-12">
      <div className="mx-auto flex max-w-[1600px] flex-col items-start gap-8 px-4 sm:gap-10 sm:px-6">
        <img src={logo} alt="wharp" className="h-8 w-auto" />
        <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span>{d.footer.rights}</span>
          <div className="ml-auto flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              to={localeTo(locale, "privacy")}
              params={params as never}
              className="hover:text-foreground"
            >
              {d.footer.privacy}
            </Link>
            <Link
              to={localeTo(locale, "terms")}
              params={params as never}
              className="hover:text-foreground"
            >
              {d.footer.terms}
            </Link>
            <a href="#" className="hover:text-foreground">
              {d.footer.support}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
