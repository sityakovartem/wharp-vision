import { createFileRoute } from "@tanstack/react-router";
import wharpLogo from "@/assets/wharp-logo.svg";

export const Route = createFileRoute("/pay")({
  head: () => ({
    meta: [
      { title: "Оплата — wharp" },
      { name: "description", content: "Переходим на страницу оплаты wharp." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PayPage,
});

function PayPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 45%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 70%)",
        }}
      />

      <div className="flex min-h-screen flex-col items-center justify-center px-6">
        <div className="relative flex h-48 w-48 items-center justify-center">
          {/* Conic-gradient ring spinner */}
          <div
            className="absolute inset-0 rounded-full animate-[spin_1.2s_linear_infinite]"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, color-mix(in oklab, var(--primary) 80%, transparent) 300deg, var(--primary) 360deg)",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))",
            }}
          />

          {/* Soft pulsing glow */}
          <div
            className="absolute h-28 w-28 rounded-full animate-pulse"
            style={{
              background:
                "radial-gradient(circle, color-mix(in oklab, var(--primary) 40%, transparent), transparent 70%)",
              filter: "blur(10px)",
            }}
          />

          {/* Logo */}
          <img
            src={wharpLogo}
            alt="wharp"
            className="relative h-14 w-auto"
          />
        </div>

        <div className="mt-12 flex flex-col items-center gap-3">
          <p className="text-sm tracking-wide text-muted-foreground">
            Открываем страницу оплаты
          </p>
          <div className="flex gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[pulse_1.2s_ease-in-out_infinite]" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[pulse_1.2s_ease-in-out_0.2s_infinite]" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[pulse_1.2s_ease-in-out_0.4s_infinite]" />
          </div>
        </div>
      </div>
    </main>
  );
}
