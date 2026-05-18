import type { Dict } from "@/lib/i18n";

export function Marquee({ d }: { d: Dict }) {
  const words = d.marquee;
  return (
    <div className="relative overflow-hidden bg-transparent py-8">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-32 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-32 bg-gradient-to-l from-background to-transparent" />
      <div className="flex animate-marquee whitespace-nowrap">
        {[...words, ...words, ...words].map((w, i) => (
          <span key={i} className="mx-8 inline-flex items-center gap-8 text-mono text-sm uppercase tracking-widest text-muted-foreground/70">
            {w}
            <span className="text-primary">●</span>
          </span>
        ))}
      </div>
    </div>
  );
}
