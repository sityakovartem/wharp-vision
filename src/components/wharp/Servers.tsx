import mockup from "@/assets/servers-mockup.webp";
import type { Dict } from "@/lib/i18n";

export function Servers({ d }: { d: Dict }) {
  if (!d.servers) return null;
  return (
    <section className="relative isolate overflow-hidden py-16 md:py-24">
      <div className="absolute left-1/2 top-1/2 -z-10 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-[140px]" />

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-2 md:gap-16">

        <div className="flex flex-col items-start md:order-1">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs uppercase tracking-wider text-muted-foreground backdrop-blur">
            {d.servers.tag}
          </span>

          <h2 className="text-display text-[clamp(2.25rem,5vw,4.5rem)] uppercase leading-[0.95]">
            {d.servers.titleA}
            <br />
            <span className="text-primary">{d.servers.titleB}</span>
          </h2>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground md:text-xl">
            {d.servers.body}
          </p>
        </div>

        <div className="flex justify-center md:order-2 md:justify-start">
          <img
            src={mockup}
            alt={d.servers.titleA}
            className="w-full max-w-[380px] drop-shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
            loading="lazy"
            decoding="async"
            width={800}
            height={1577}
          />
        </div>
      </div>
    </section>
  );
}
