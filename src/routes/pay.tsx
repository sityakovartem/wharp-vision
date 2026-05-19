import { createFileRoute } from "@tanstack/react-router";
import wharpLogo from "@/assets/wharp-logo.svg";

export const Route = createFileRoute("/pay")({
  head: () => ({
    meta: [
      { title: "Оплата — wharp" },
      { name: "description", content: "Перенаправляем тебя на безопасную страницу оплаты подписки wharp. Это займёт пару секунд — оставайся на странице." },
      { property: "og:title", content: "Оплата — wharp" },
      { property: "og:description", content: "Безопасный переход на страницу оплаты подписки wharp. Никаких лишних шагов — только быстрый редирект." },
      { property: "og:url", content: "https://wharp.pro/pay" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "canonical", href: "https://wharp.pro/pay" }],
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

      <div className="flex min-h-screen flex-col items-center justify-center gap-10 px-6">
        <img src={wharpLogo} alt="wharp" className="h-12 w-auto" />

        <div className="flex flex-col items-center gap-8">
          <p className="text-sm tracking-wide text-muted-foreground">
            Перенаправляем на страницу оплаты
          </p>

          {/* Bouncing bars spinner */}
          <div className="flex h-10 items-center gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="block w-1.5 rounded-full bg-primary"
                style={{
                  animation: `payBars 1s ease-in-out ${i * 0.12}s infinite`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes payBars {
          0%, 100% { height: 25%; opacity: 0.5; }
          50% { height: 100%; opacity: 1; }
        }
      `}</style>
    </main>
  );
}
