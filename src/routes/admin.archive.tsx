import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Loader2, Star, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { formatMskSmart } from "@/lib/time";
import { useCurrentService } from "@/hooks/useCurrentService";
import { SERVICE_LABELS } from "@/lib/services";
import { listClosedTickets, type ClosedTicketRow } from "@/lib/subscribers.functions";

export const Route = createFileRoute("/admin/archive")({
  component: ArchivePage,
});

const PAGE = 50;

function ArchivePage() {
  const svc = useCurrentService();
  const fetchRows = useServerFn(listClosedTickets);
  const [rows, setRows] = useState<ClosedTicketRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!svc.ready) return;
    setLoading(true);
    try {
      const r = await fetchRows({
        data: { service: svc.service, q, offset, limit: PAGE },
      });
      setRows(r.rows);
      setTotal(r.total);
    } catch (e) {
      toast.error("Не удалось загрузить архив");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [fetchRows, svc.ready, svc.service, q, offset]);


  useEffect(() => { load(); }, [load]);

  useEffect(() => { setOffset(0); }, [svc.service, q]);

  const pages = useMemo(() => ({
    from: total === 0 ? 0 : offset + 1,
    to: Math.min(offset + PAGE, total),
  }), [offset, total]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Архив тикетов</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            закрытые обращения · всего {total.toLocaleString("ru-RU")}
          </p>
        </div>
        <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
          <form
            className="relative flex-1 sm:flex-initial"
            onSubmit={(e) => { e.preventDefault(); setQ(qInput); }}
          >
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Поиск по теме / username"
              className="pl-8 h-9 w-full sm:w-80"
            />
          </form>
          <Button variant="outline" size="sm" onClick={() => load()} disabled={loading} className="h-9">
            <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2 font-medium">ID</th>
                <th className="text-left px-3 py-2 font-medium">Тема</th>
                {svc.availableServices.length > 1 && <th className="text-left px-3 py-2 font-medium">Сервис</th>}
                <th className="text-left px-3 py-2 font-medium">Клиент</th>
                <th className="text-left px-3 py-2 font-medium">Создано</th>
                <th className="text-left px-3 py-2 font-medium">Закрыто</th>
                <th className="text-left px-3 py-2 font-medium">Оценка</th>
              </tr>
            </thead>
            <tbody>
              {rows === null ? (
                <tr><td colSpan={7} className="py-10 text-center"><Loader2 className="h-5 w-5 animate-spin inline" /></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-muted-foreground">Ничего не найдено</td></tr>
              ) : rows.map((t) => (
                <tr key={t.id} className="border-t border-border hover:bg-muted/30">
                  <td className="px-3 py-2 font-mono text-xs">
                    <Link to="/admin/tickets/$id" params={{ id: t.id }} className="text-primary hover:underline">
                      #{t.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-3 py-2 max-w-[260px] truncate">{t.topic || t.subject || "—"}</td>
                  {svc.availableServices.length > 1 && (
                    <td className="px-3 py-2 text-xs">
                      <Badge variant="secondary">{SERVICE_LABELS[t.service as keyof typeof SERVICE_LABELS] ?? t.service}</Badge>
                    </td>
                  )}

                  <td className="px-3 py-2 text-xs">
                    {t.telegram_username ? `@${t.telegram_username}` : t.telegram_chat_id ? `id:${t.telegram_chat_id}` : "—"}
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
        <div className="flex items-center justify-between px-3 py-2 border-t border-border text-xs text-muted-foreground">
          <span>{pages.from}–{pages.to} из {total.toLocaleString("ru-RU")}</span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline" size="sm" className="h-7 px-2"
              disabled={offset === 0 || loading}
              onClick={() => setOffset(Math.max(0, offset - PAGE))}
            ><ChevronLeft className="h-4 w-4" /></Button>
            <Button
              variant="outline" size="sm" className="h-7 px-2"
              disabled={offset + PAGE >= total || loading}
              onClick={() => setOffset(offset + PAGE)}
            ><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
