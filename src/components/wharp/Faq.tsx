import { useState } from "react";
import type { Dict } from "@/lib/i18n";

export function Faq({ d }: { d: Dict }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative py-20 md:py-32">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-10 md:mb-12">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">{d.faq.tag}</div>
          <h2 className="text-display mt-4 text-4xl uppercase sm:text-5xl md:text-6xl">
            {d.faq.titleA}
            <br />
            {d.faq.titleB}
          </h2>
        </div>


        <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {d.faq.items.map((it, i) => {
            const isOpen = open === i;
            return (
              <button
                key={it.q}
                onClick={() => setOpen(isOpen ? null : i)}
                className="block w-full text-left transition-colors hover:bg-surface-elevated"
              >
                <div className="flex items-center justify-between px-5 py-5 sm:px-6 sm:py-6 md:px-8">
                  <span className="pr-2 text-base text-foreground sm:text-lg md:text-xl">{it.q}</span>

                  <span
                    className={`ml-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-primary transition-transform ${
                      isOpen ? "rotate-45 bg-primary text-primary-foreground" : ""
                    }`}
                  >
                    +
                  </span>
                </div>
                <div
                  className={`grid overflow-hidden px-5 transition-all duration-300 sm:px-6 md:px-8 ${
                    isOpen ? "grid-rows-[1fr] pb-5 sm:pb-6" : "grid-rows-[0fr]"
                  }`}
                >
                  <p className="min-h-0 max-w-3xl text-base text-muted-foreground md:text-lg">{it.a}</p>

                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
