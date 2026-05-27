import { createFileRoute } from "@tanstack/react-router";
import { XCircle } from "lucide-react";
import { SUPPORT_URL } from "@/lib/support";

export const Route = createFileRoute("/pay/failed")({
  head: () => ({
    meta: [
      { title: "Оплата не прошла — wharp" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PayFailedPage,
});

function PayFailedPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 30%, color-mix(in oklab, var(--destructive) 18%, transparent), transparent 70%)",
        }}
      />

      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center gap-8 px-6 py-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <XCircle className="!h-12 !w-12" />
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Оплата не прошла
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Платёж не был завершён. Деньги не списаны. Попробуйте ещё раз или выберите другой способ оплаты — если ошибка повторится, напишите в поддержку.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.assign(SUPPORT_URL || "#")}
          className="relative z-10 flex w-full touch-manipulation items-center justify-center rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90 active:opacity-80"
        >
          Написать в поддержку
        </button>
      </div>
    </main>
  );
}
