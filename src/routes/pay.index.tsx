import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import wharpLogo from "@/assets/wharp-logo.svg";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SUPPORT_URL } from "@/lib/support";

export const Route = createFileRoute("/pay/")({
  head: () => {
    const title = "Оплата подписки — wharp";
    const description = "Выбери срок подписки wharp и переходи к безопасной оплате.";
    const url = "https://wharp.pro/pay";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex, nofollow" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: PayPage,
});

type Plan = {
  id: "1m" | "6m" | "12m";
  months: number;
  price: number;
  label: string;
  perMonth: number;
  badge?: string;
};

const PLANS: Plan[] = [
  { id: "1m", months: 1, price: 249, label: "1 месяц", perMonth: 249 },
  { id: "6m", months: 6, price: 747, label: "6 месяцев", perMonth: 124.5, badge: "−50%" },
  { id: "12m", months: 12, price: 1195, label: "12 месяцев", perMonth: 99.58, badge: "Выгодно" },
];

// TODO: заменить на реальный endpoint бэкенда
const PAYMENT_ENDPOINT = "/api/payment/create";

function PayPage() {
  const [selected, setSelected] = useState<Plan["id"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPlan = PLANS.find((p) => p.id === selected) ?? null;

  const handlePay = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(window.location.search);
      const userId = params.get("id") ?? params.get("user_id") ?? undefined;
      const res = await fetch(PAYMENT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          plan: selectedPlan.id,
          months: selectedPlan.months,
          amount: selectedPlan.price,
        }),
      });
      if (!res.ok) throw new Error(`Ошибка ${res.status}`);
      const data = (await res.json()) as { url?: string; payment_url?: string };
      const url = data.url ?? data.payment_url;
      if (!url) throw new Error("Не получили ссылку на оплату");
      window.location.href = url;
    } catch {
      setError("Не удалось создать ссылку на оплату. Проверьте интернет и попробуйте ещё раз — если ошибка повторится, напишите нам в поддержку.");
      setLoading(false);
    }
  };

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

      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center gap-10 px-6 py-12">
        <img src={wharpLogo} alt="wharp" className="h-10 w-auto" />

        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Выберите срок подписки
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Чем больше срок — тем выгоднее цена.
          </p>
        </div>

        <div className="grid w-full gap-3">
          {PLANS.map((plan) => {
            const isActive = selected === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelected(plan.id)}
                className={cn(
                  "group relative flex items-center justify-between rounded-2xl border bg-card/60 px-5 py-4 text-left transition-all backdrop-blur",
                  "hover:border-primary/60 hover:bg-card",
                  isActive
                    ? "border-primary ring-2 ring-primary/40 shadow-[0_10px_40px_-15px_color-mix(in_oklab,var(--primary)_60%,transparent)]"
                    : "border-border",
                )}
              >
                <div className="flex items-center gap-4">
                  <span
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors",
                      isActive ? "border-primary bg-primary" : "border-muted-foreground/40",
                    )}
                  >
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-primary-foreground" />
                    )}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-medium">{plan.label}</span>
                      {plan.badge && (
                        <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {plan.perMonth.toLocaleString("ru-RU", { maximumFractionDigits: 0 })} ₽ / мес
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold">
                    {plan.price.toLocaleString("ru-RU")} ₽
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="w-full rounded-2xl border border-destructive/30 bg-destructive/10 p-4" role="alert">
            <p className="text-sm text-destructive">{error}</p>
            <button
              type="button"
              onClick={() => window.location.assign(SUPPORT_URL || "#")}
              className="relative z-10 mt-3 flex w-full touch-manipulation items-center justify-center rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90 active:opacity-80"
            >
              Написать в поддержку
            </button>
          </div>
        )}

        <Button
          size="lg"
          disabled={!selected || loading}
          onClick={handlePay}
          className="w-full h-14 text-base font-semibold rounded-2xl"
        >
          {loading
            ? "Создаём ссылку…"
            : selectedPlan
              ? `Оплатить ${selectedPlan.price.toLocaleString("ru-RU")} ₽`
              : "Оплатить"}
        </Button>
      </div>
    </main>
  );
}
