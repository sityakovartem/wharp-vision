import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Star, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMskSmart } from "@/lib/time";
import { SERVICE_LABELS } from "@/lib/services";
import { listTicketsByTelegramUserId, type UserTicketRow } from "@/lib/subscribers.functions";

export const Route = createFileRoute("/admin/users/tg/$tgId")({
  component: UserTicketsPage,
});

function UserTicketsPage() {
  const { tgId } = Route.useParams();
  const fetchRows = useServerFn(listTicketsByTelegramUserId);
  const [rows, setRows] = useState<UserTicketRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const id = Number(tgId);
    if (!Number.isFinite(id) || id <= 0) {
      setError("Некорректный TG ID");
      return;
    }
    setLoading(true);
    fetchRows({ data: { tg_user_id: id } })
      .then((r) => {
        if (cancelled) return;
        setRows(r.rows);
        setTotal(r.total);
      })
      .catch((e) => !cancelled && setError(e?.message || "Ошибка"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [tgId, fetchRows]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin"><ArrowLeft className="h-4 w-4" /> Назад</Link>
        </Button>
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
            История тикетов
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            TG ID <span className="font-mono">{tgId}</span> · всего {total}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">ID</th>
                <th className="text-left px-3 py-2 font-medium">Тема</th>
                <th className="text-left px-3 py-2 font-medium">Сервис</th>
                <th className="text-left px-3 py-2 font-medium">Статус</th>
                <th className="text-left px-3 py-2 font-medium">Создан</th>
                <th className="text-left px-3 py-2 font-medium">Закрыт</th>
                <th className="text-left px-3 py-2 font-medium">Оценка</th>
              </tr>
            </thead>
            <tbody>
              {error ? (
                <tr><td colSpan={7} className="py-10 text-center text-destructive">{error}</td></tr>
              ) : rows === null || loading ? (
                <tr><td colSpan={7} className="py-10 text-center"><Loader2 className="h-5 w-5 animate-spin inline" /></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-muted-foreground">Тикетов нет</td></tr>
              ) : rows.map((t) => (
                <tr key={t.id} className="border-t border-border hover:bg-muted/30">
                  <td className="px-3 py-2 font-mono text-xs">
                    <Link to="/admin/tickets/$id" params={{ id: t.id }} className="text-primary hover:underline">
                      #{t.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-3 py-2 max-w-[260px] truncate">{t.topic || t.subject || "—"}</td>
                  <td className="px-3 py-2 text-xs">
                    <Badge variant="secondary">
                      {SERVICE_LABELS[t.service as keyof typeof SERVICE_LABELS] ?? t.service}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    <Badge variant={t.status === "closed" ? "secondary" : "default"}>{t.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">{formatMskSmart(t.created_at)}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">
                    {t.closed_at ? formatMskSmart(t.closed_at) : "—"}
                  </td>
                  <td className="px-3 py-2">
                    {t.rating ? (
                      <span className="inline-flex items-center gap-0.5 text-xs">
                        <Star className="h-3 w-3 fill-current" />{t.rating}
                      </span>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
