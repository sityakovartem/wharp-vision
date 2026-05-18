import type { Dict } from "@/lib/i18n";

export function Marquee({ d }: { d: Dict }) {
  const words = d.marquee;
  return (
    <div className="relative overflow-hidden border-y border-border bg-surface py-6">
      <div className="flex animate-marquee whitespace-nowrap">
        {[...words, ...words, ...words].map((w, i) => (
          <span key={i} className="mx-8 inline-flex items-center gap-8 text-mono text-sm uppercase tracking-widest text-muted-foreground">
            {w}
            <span className="text-primary">●</span>
          </span>
        ))}
      </div>
    </div>
  );
}
