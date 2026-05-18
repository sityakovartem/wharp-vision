import logo from "@/assets/wharp-logo.svg";
import type { Dict } from "@/lib/i18n";

export function Footer({ d }: { d: Dict }) {
  return (
    <footer className="border-t border-border py-12">
      <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-6 px-6 md:flex-row">
        <div className="flex items-center gap-3">
          <img src={logo} alt="wharp" className="h-7 w-auto" />
          <span className="text-xs text-muted-foreground">{d.footer.rights}</span>
        </div>
        <div className="flex items-center gap-6 text-xs text-muted-foreground">
          <a href="#" className="hover:text-foreground">{d.footer.privacy}</a>
          <a href="#" className="hover:text-foreground">{d.footer.terms}</a>
          <a href="#" className="hover:text-foreground">{d.footer.support}</a>
        </div>
      </div>
    </footer>
  );
}
