import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import wharpLogo from "@/assets/wharp-logo.svg";
import { Button } from "@/components/ui/button";
import { SUPPORT_URL } from "@/lib/support";

export const Route = createFileRoute("/pay/success")({
  head: () => ({
    meta: [
      { title: "Оплата прошла успешно — wharp" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PaySuccessPage,
});

function PaySuccessPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 30%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 70%)",
        }}
      />

      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
        <img src={wharpLogo} alt="wharp" className="h-10 w-auto" />

        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 className="!h-12 !w-12" />
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Оплата прошла успешно
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Спасибо! Подписка уже активирована. Можно возвращаться в приложение и пользоваться сервисом.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3">
          <Button asChild size="lg" className="w-full h-14 text-base font-semibold rounded-2xl">
            <Link to="/">Вернуться на главную</Link>
          </Button>
          <button
            type="button"
            onClick={() => window.location.assign(SUPPORT_URL || "#")}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Нужна помощь? Написать в поддержку
          </button>
        </div>
      </div>
    </main>
  );
}
