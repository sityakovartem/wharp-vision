import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import wharpLogo from "@/assets/wharp-logo.svg";

const PAYMENT_URL = "https://wharp.app/checkout";
const REDIRECT_DELAY_MS = 1000;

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
  useEffect(() => {
    const url = new URL(window.location.href);
    const target = url.searchParams.get("to") || PAYMENT_URL;
    const t = setTimeout(() => {
      window.location.replace(target);
    }, REDIRECT_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Ambient gradient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 40%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          background:
            "radial-gradient(40% 35% at 50% 60%, color-mix(in oklab, var(--primary) 18%, transparent), transparent 70%)",
        }}
      />

      <div className="flex min-h-screen flex-col items-center justify-center px-6">
        <div className="relative flex items-center justify-center">
          {/* Outer rotating ring */}
          <div className="absolute h-44 w-44 animate-[spin_2.4s_linear_infinite] rounded-full border border-transparent [border-top-color:var(--primary)] [border-right-color:color-mix(in_oklab,var(--primary)_40%,transparent)]" />
          {/* Inner counter-rotating ring */}
          <div className="absolute h-32 w-32 animate-[spin_1.6s_linear_infinite_reverse] rounded-full border border-transparent [border-bottom-color:color-mix(in_oklab,var(--primary)_70%,transparent)]" />
          {/* Soft glow pulse */}
          <div
            className="absolute h-24 w-24 rounded-full animate-pulse"
            style={{
              background:
                "radial-gradient(circle, color-mix(in oklab, var(--primary) 35%, transparent), transparent 70%)",
              filter: "blur(8px)",
            }}
          />
          {/* Logo */}
          <img
            src={wharpLogo}
            alt="wharp"
            className="relative h-16 w-auto animate-[fade-in_0.4s_ease-out]"
          />
        </div>

        <div className="mt-12 flex flex-col items-center gap-2 animate-[fade-in_0.6s_ease-out]">
          <p className="text-sm tracking-wide text-muted-foreground">
            Открываем страницу оплаты
          </p>
          <div className="flex gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[pulse_1.2s_ease-in-out_infinite]" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[pulse_1.2s_ease-in-out_infinite_0.2s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[pulse_1.2s_ease-in-out_infinite_0.4s]" />
          </div>
        </div>
      </div>
    </main>
  );
}
