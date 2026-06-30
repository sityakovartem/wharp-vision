import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Loader2, RefreshCw, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { toast } from "sonner";
import { formatMskSmart } from "@/lib/time";
import { listSubscribers, type SubscriberRow } from "@/lib/subscribers.functions";

export const Route = createFileRoute("/admin/subscribers")({
  component: SubscribersPage,
});

const BOTS = [
  { key: "horda" as const, label: "Хорда ВПН" },
  { key: "hit" as const, label: "HitVPN" },
];

const PAGE = 50;

function SubscribersPage() {
  const fetchRows = useServerFn(listSubscribers);
  const [bot, setBot] = useState<"horda" | "hit">("horda");
  const [filter, setFilter] = useState<"active" | "blocked" | "all">("active");
  const [rows, setRows] = useState<SubscriberRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetchRows({ data: { bot, q, blocked: filter, offset, limit: PAGE } });
      setRows(r.rows);
      setTotal(r.total);
    } catch (e) {
      toast.error("Не удалось загрузить");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [fetchRows, bot, q, filter, offset]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setOffset(0); }, [bot, q, filter]);

  const pages = useMemo(() => ({
    from: total === 0 ? 0 : offset + 1,
    to: Math.min(offset + PAGE, total),
  }), [offset, total]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Users className="h-5 w-5" /> Подписчики ботов
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">всего {total.toLocaleString("ru-RU")}</p>
        </div>
        <div className="flex items-center gap-2 ml-auto flex-wrap">
          <div className="inline-flex rounded-md border border-border bg-background p-0.5">
            {BOTS.map((b) => (
              <button
                key={b.key}
                onClick={() => setBot(b.key)}
                className={`px-3 py-1 text-xs rounded transition-colors ${
                  bot === b.key ? "bg-muted text-foreground font-medium" : "text-muted-foreground hover:text-foreground"
                }`}
              >{b.label}</button>
            ))}
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="active">Активные</option>
            <option value="blocked">Заблокировали бота</option>
            <option value="all">Все</option>
          </select>
          <form
            className="relative"
            onSubmit={(e) => { e.preventDefault(); setQ(qInput); }}
          >
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="username / имя / chat_id"
              className="pl-8 h-9 w-64"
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
                <th className="text-left px-3 py-2 font-medium">chat_id</th>
                <th className="text-left px-3 py-2 font-medium">@username</th>
                <th className="text-left px-3 py-2 font-medium">Имя</th>
                <th className="text-left px-3 py-2 font-medium">Источник</th>
                <th className="text-left px-3 py-2 font-medium">Статус</th>
                <th className="text-left px-3 py-2 font-medium">Подписан</th>
              </tr>
            </thead>
            <tbody>
              {rows === null ? (
                <tr><td colSpan={6} className="py-10 text-center"><Loader2 className="h-5 w-5 animate-spin inline" /></td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">Пусто</td></tr>
              ) : rows.map((r) => (
                <tr key={r.chat_id} className="border-t border-border hover:bg-muted/30">
                  <td className="px-3 py-2 font-mono text-xs">{r.chat_id}</td>
                  <td className="px-3 py-2 text-xs">{r.username ? `@${r.username}` : "—"}</td>
                  <td className="px-3 py-2 text-xs">{[r.first_name, r.last_name].filter(Boolean).join(" ") || "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{r.source_key || "—"}</td>
                  <td className="px-3 py-2">
                    {r.blocked
                      ? <Badge variant="destructive">заблокирован</Badge>
                      : <Badge variant="secondary">активен</Badge>}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">{formatMskSmart(r.subscribed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-3 py-2 border-t border-border text-xs text-muted-foreground">
          <span>{pages.from}–{pages.to} из {total.toLocaleString("ru-RU")}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-7 px-2"
              disabled={offset === 0 || loading}
              onClick={() => setOffset(Math.max(0, offset - PAGE))}
            ><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm" className="h-7 px-2"
              disabled={offset + PAGE >= total || loading}
              onClick={() => setOffset(offset + PAGE)}
            ><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>
    </div>
  );
}
