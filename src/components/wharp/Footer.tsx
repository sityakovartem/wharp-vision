import { Link } from "@tanstack/react-router";
import logo from "@/assets/wharp-logo.svg";
import { SUPPORT_URL } from "@/lib/support";
import type { Dict, Locale } from "@/lib/i18n";

export function Footer({ d }: { d: Dict; locale: Locale }) {
  return (
    <footer className="border-t border-border py-12">
      <div className="mx-auto flex max-w-[1600px] flex-col items-start gap-8 px-4 sm:gap-10 sm:px-6">
        <img src={logo} alt="wharp" className="h-8 w-auto" />
        <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span>{d.footer.rights}</span>
          <div className="ml-auto flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/privacy" className="hover:text-foreground">
              {d.footer.privacy}
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              {d.footer.terms}
            </Link>
            <a href={SUPPORT_URL || "#"} className="hover:text-foreground">
              {d.footer.support}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
