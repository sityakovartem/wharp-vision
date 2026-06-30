import { useCallback, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Send, Loader2, Square, Megaphone, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { broadcastBatch } from "@/lib/subscribers.functions";

export const Route = createFileRoute("/admin/broadcast")({
  component: BroadcastPage,
});

const BOTS = [
  { key: "horda" as const, label: "Хорда ВПН" },
  { key: "hit" as const, label: "HitVPN" },
];

const BATCH = 100;

type Stats = { sent: number; failed: number; blockedNow: number; processed: number; total: number };

function BroadcastPage() {
  const send = useServerFn(broadcastBatch);
  const [bot, setBot] = useState<"horda" | "hit">("horda");
  const [text, setText] = useState("");
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [confirm, setConfirm] = useState(false);
  const stopRef = useRef(false);

  const start = useCallback(async () => {
    if (!text.trim()) { toast.error("Введите текст"); return; }
    setConfirm(false);
    setRunning(true);
    stopRef.current = false;
    setStats({ sent: 0, failed: 0, blockedNow: 0, processed: 0, total: 0 });
    let offset = 0;
    try {
      while (!stopRef.current) {
        const r = await send({ data: { bot, text: text.trim(), offset, batchSize: BATCH } });
        setStats((s) => ({
          sent: (s?.sent ?? 0) + r.sent,
          failed: (s?.failed ?? 0) + r.failed,
          blockedNow: (s?.blockedNow ?? 0) + r.blockedNow,
          processed: r.processed,
          total: r.total,
        }));
        if (!r.hasMore) break;
        offset = r.nextOffset;
      }
      toast.success(stopRef.current ? "Рассылка остановлена" : "Рассылка завершена");
    } catch (e) {
      toast.error("Ошибка рассылки");
      console.error(e);
    } finally {
      setRunning(false);
    }
  }, [bot, text, send]);

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Megaphone className="h-5 w-5" /> Рассылка
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          сообщение уйдёт всем активным подписчикам выбранного бота
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-4">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Бот</label>
          <div className="inline-flex rounded-md border border-border bg-background p-0.5 ml-2">
            {BOTS.map((b) => (
              <button
                key={b.key}
                disabled={running}
                onClick={() => setBot(b.key)}
                className={`px-3 py-1 text-xs rounded transition-colors ${
                  bot === b.key ? "bg-muted text-foreground font-medium" : "text-muted-foreground hover:text-foreground"
                }`}
              >{b.label}</button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Текст (до 4000 символов)</label>
          <Textarea
            rows={8}
            value={text}
            disabled={running}
            onChange={(e) => setText(e.target.value)}
            placeholder="Здравствуйте! Хотим сообщить…"
            maxLength={4000}
          />
          <div className="text-[11px] text-muted-foreground text-right">{text.length} / 4000</div>
        </div>

        <div className="flex items-center gap-2">
          {!running ? (
            <Button onClick={() => setConfirm(true)} disabled={!text.trim()} className="gap-2">
              <Send className="h-4 w-4" /> Начать рассылку
            </Button>
          ) : (
            <Button variant="destructive" onClick={() => { stopRef.current = true; }} className="gap-2">
              <Square className="h-4 w-4" /> Остановить
            </Button>
          )}
          {running && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>

        {confirm && !running && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="font-medium">Подтвердите отправку</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Сообщение будет отправлено всем активным подписчикам бота «{BOTS.find((b) => b.key === bot)?.label}». Действие нельзя отменить.
              </div>
              <div className="mt-2 flex gap-2">
                <Button size="sm" onClick={start}>Отправить</Button>
                <Button size="sm" variant="outline" onClick={() => setConfirm(false)}>Отмена</Button>
              </div>
            </div>
          </div>
        )}

        {stats && (
          <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">отправлено: {stats.sent}</Badge>
              <Badge variant="outline">ошибок: {stats.failed}</Badge>
              <Badge variant="destructive">заблокировали: {stats.blockedNow}</Badge>
              <span className="text-xs text-muted-foreground ml-auto">
                {stats.processed.toLocaleString("ru-RU")} / {stats.total.toLocaleString("ru-RU")}
              </span>
            </div>
            <div className="h-2 rounded-full bg-background overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: stats.total ? `${Math.min(100, (stats.processed / stats.total) * 100)}%` : "0%" }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
