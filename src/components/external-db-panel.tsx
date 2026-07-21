import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Database, Loader2, RefreshCcw, Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getExternalUserData, type ExternalUserData } from "@/lib/external-db.functions";

type Props = {
  ticketId: string;
  telegramUserId: number | null;
};

const UI_TIMEOUT_MS = 15_000;

function withUiTimeout<T>(promise: Promise<T>, ms = UI_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`БД сервиса не ответила за ${ms / 1000} сек.`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function useExternalData(ticketId: string, kind: "summary" | "extended", enabled: boolean) {
  const fn = useServerFn(getExternalUserData);
  const [data, setData] = useState<ExternalUserData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await withUiTimeout(fn({ data: { ticket_id: ticketId, kind } }));
      setData(res);
    } catch (e: any) {
      setError(e?.message || "Ошибка");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!enabled) return;
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId, kind, enabled]);

  return { data, loading, error, reload };
}

function renderCell(v: unknown) {
  if (v === null || v === undefined) return <span className="text-muted-foreground">—</span>;
  const s = String(v);
  if (s.length > 160) return <span title={s}>{s.slice(0, 160)}…</span>;
  return s;
}

function SummaryBlock({ ticketId }: { ticketId: string }) {
  const { data, loading, error, reload } = useExternalData(ticketId, "summary", true);

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" /> Загружаем…
      </div>
    );
  }
  if (error) {
    return <div className="text-xs text-destructive">Ошибка: {error}</div>;
  }
  if (!data || !data.configured) {
    return (
      <div className="text-xs text-muted-foreground">
        {data && !data.tg_id ? "Нет TG ID у тикета." : "БД сервиса не настроена."}
      </div>
    );
  }

  const firstRow = data.results[0]?.rows[0];
  return (
    <div className="space-y-2">
      {data.results.map((r) => (
        <div key={r.name} className="space-y-1">
          {r.error ? (
            <div className="text-xs text-destructive break-all">
              {r.name}: {r.error}
            </div>
          ) : r.rows.length === 0 ? (
            <div className="text-xs text-muted-foreground">{r.name}: нет данных</div>
          ) : (
            <div className="space-y-0.5 text-xs">
              {Object.entries(r.rows[0]).slice(0, 6).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-muted-foreground truncate max-w-[45%]">{k}</span>
                  <span className="font-mono truncate max-w-[55%] text-right">{renderCell(v)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      {firstRow === undefined && null}
      <button
        type="button"
        onClick={reload}
        disabled={loading}
        className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
      >
        <RefreshCcw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> обновить
      </button>
    </div>
  );
}

function ExtendedTable({ result }: { result: ExternalUserData["results"][number] }) {
  if (result.error) {
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive break-all">
        {result.error}
      </div>
    );
  }
  if (result.rows.length === 0) {
    return <div className="text-xs text-muted-foreground">Нет данных</div>;
  }
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-xs">
        <thead className="bg-muted">
          <tr>
            {result.columns.map((c) => (
              <th key={c} className="px-2 py-1.5 text-left font-medium text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row, i) => (
            <tr key={i} className="border-t border-border">
              {result.columns.map((c) => (
                <td key={c} className="px-2 py-1.5 align-top font-mono">
                  {renderCell(row[c])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {result.rowCount > result.rows.length && (
        <div className="px-2 py-1 text-[11px] text-muted-foreground">
          Показано {result.rows.length} из {result.rowCount}
        </div>
      )}
    </div>
  );
}

function ExtendedDialog({ ticketId, open, onOpenChange }: {
  ticketId: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data, loading, error, reload } = useExternalData(ticketId, "extended", open);
  return (
    <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Database className="h-4 w-4" /> Данные из БД сервиса
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        {loading && !data ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Загружаем…
          </div>
        ) : error ? (
          <div className="text-sm text-destructive">Ошибка: {error}</div>
        ) : !data?.configured ? (
          <div className="text-sm text-muted-foreground">
            {data && !data.tg_id ? "Нет Telegram ID у тикета." : "БД сервиса не настроена."}
          </div>
        ) : (
          <>
            {data.results.map((r) => (
              <div key={r.name} className="space-y-1.5">
                <div className="text-sm font-medium">{r.name}</div>
                <ExtendedTable result={r} />
              </div>
            ))}
            <div className="pt-2">
              <Button size="sm" variant="outline" onClick={reload} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
                Обновить
              </Button>
            </div>
          </>
        )}
      </div>
    </DialogContent>
  );
}

export function ExternalDbPanel({ ticketId, telegramUserId }: Props) {
  const [open, setOpen] = useState(false);
  if (!telegramUserId) return null;
  return (
    <div className="col-span-2 lg:col-span-1 rounded-lg border border-border bg-muted/30 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1">
          <Database className="h-3 w-3" /> БД сервиса
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button
              type="button"
              className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
            >
              <Maximize2 className="h-3 w-3" /> подробнее
            </button>
          </DialogTrigger>
          <ExtendedDialog ticketId={ticketId} open={open} onOpenChange={setOpen} />
        </Dialog>
      </div>
      <SummaryBlock ticketId={ticketId} />
    </div>
  );
}
