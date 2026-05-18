import { useState } from "react";

const items = [
  {
    q: "Is it actually safe?",
    a: "Yes. wharp uses modern encryption standards (XRAY-CORE Reality, WireGuard) and stores zero personal data. All traffic is tunneled end-to-end and never touches our infrastructure.",
  },
  {
    q: "Can I use my own server?",
    a: "Of course — that's the whole point. wharp works with any standard VLESS, XRAY or WireGuard config. Paste a link or import from clipboard and you're online.",
  },
  {
    q: "Where do I get a config key?",
    a: "Any provider that supports XRAY-CORE or WireGuard will give you one. Or spin up your own VPS in 10 minutes — we have a guide.",
  },
  {
    q: "Do you log anything?",
    a: "No. No traffic logs, no connection logs, no analytics on what you visit. The app sends crash reports only if you opt in.",
  },
  {
    q: "How much does it cost?",
    a: "wharp the app is free. Server access depends on whoever provides your config — you can also self-host for the price of a small VPS.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative py-32">
      <div className="mx-auto max-w-4xl px-6">
        <div className="mb-12">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">/ faq</div>
          <h2 className="text-display mt-4 text-5xl uppercase md:text-6xl">
            Questions,
            <br />
            answered.
          </h2>
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
          {items.map((it, i) => {
            const isOpen = open === i;
            return (
              <button
                key={it.q}
                onClick={() => setOpen(isOpen ? null : i)}
                className="block w-full text-left transition-colors hover:bg-surface-elevated"
              >
                <div className="flex items-center justify-between px-6 py-6 md:px-8">
                  <span className="text-lg text-foreground md:text-xl">{it.q}</span>
                  <span
                    className={`ml-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-primary transition-transform ${
                      isOpen ? "rotate-45 bg-primary text-primary-foreground" : ""
                    }`}
                  >
                    +
                  </span>
                </div>
                <div
                  className={`grid overflow-hidden px-6 transition-all duration-300 md:px-8 ${
                    isOpen ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"
                  }`}
                >
                  <p className="min-h-0 max-w-2xl text-sm text-muted-foreground">{it.a}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
