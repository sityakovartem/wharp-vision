import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Database, Loader2, RefreshCcw, Maximize2, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getExternalUserData, type ExternalUserData } from "@/lib/external-db.functions";
import type { QueryResult, JsonCell } from "@/lib/external-db/client.server";
import type { FieldFormat } from "@/lib/external-db/queries";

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

/* ---------------- форматирование ---------------- */

function formatValue(v: JsonCell, format?: FieldFormat): React.ReactNode {
  if (v === null || v === undefined || v === "") {
    return <span className="text-muted-foreground">—</span>;
  }
  switch (format) {
    case "date": {
      const d = new Date(String(v));
      if (isNaN(d.getTime())) return String(v);
      return d.toLocaleDateString("ru-RU");
    }
    case "datetime": {
      const d = new Date(String(v));
      if (isNaN(d.getTime())) return String(v);
      return d.toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
    }
    case "bytes_gb": {
      const n = Number(v);
      if (!isFinite(n)) return String(v);
      const gb = n / 1024 / 1024 / 1024;
      return `${gb.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ГБ`;
    }
    case "money_rub": {
      const n = Number(v);
      if (!isFinite(n)) return String(v);
      return `${n.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽`;
    }
    case "days": {
      const n = Number(v);
      if (!isFinite(n)) return String(v);
      const rem10 = n % 10;
      const rem100 = n % 100;
      const word =
        rem10 === 1 && rem100 !== 11 ? "день"
        : rem10 >= 2 && rem10 <= 4 && (rem100 < 10 || rem100 >= 20) ? "дня"
        : "дней";
      return `${n} ${word}`;
    }
    case "url": {
      const s = String(v);
      return (
        <a
          href={s}
          target="_blank"
          rel="noreferrer"
          className="text-primary hover:underline inline-flex items-center gap-1 break-all"
        >
          <ExternalLink className="h-3 w-3 shrink-0" />
          <span className="truncate">{s}</span>
        </a>
      );
    }
    default: {
      const s = String(v);
      if (s.length > 200) return <span title={s}>{s.slice(0, 200)}…</span>;
      return s;
    }
  }
}

/* ---------------- блоки ---------------- */

function BlockKv({
  result,
  compact = false,
  emptyMessage,
}: {
  result: Extract<QueryResult, { layout: "kv" }>;
  compact?: boolean;
  emptyMessage?: React.ReactNode;
}) {
  if (result.error) {
    return <div className="text-xs text-destructive break-all">{result.error}</div>;
  }
  if (result.empty) {
    return (
      <div className="text-xs text-muted-foreground">
        {emptyMessage ?? "Нет данных"}
      </div>
    );
  }
  if (compact) {
    return (
      <div className="space-y-0.5 text-xs">
        {result.fields.map((f) => (
          <div key={f.label} className="flex justify-between gap-2">
            <span className="text-muted-foreground truncate max-w-[45%]">{f.label}</span>
            <span className="font-mono truncate max-w-[55%] text-right">{formatValue(f.value, f.format)}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="rounded-md border border-border overflow-hidden">
      <dl className="divide-y divide-border text-sm">
        {result.fields.map((f) => (
          <div key={f.label} className="grid grid-cols-[40%_60%] gap-3 px-3 py-2">
            <dt className="text-muted-foreground">{f.label}</dt>
            <dd className="font-medium break-words">{formatValue(f.value, f.format)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function BlockTable({ result }: { result: Extract<QueryResult, { layout: "table" }> }) {
  if (result.error) {
    return <div className="text-xs text-destructive break-all">{result.error}</div>;
  }
  if (result.empty) {
    return <div className="text-xs text-muted-foreground">Нет данных</div>;
  }
  return (
    <div className="rounded-md border border-border overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-muted">
          <tr>
            {result.columns.map((c) => (
              <th key={c.key} className="px-2 py-1.5 text-left font-medium text-muted-foreground whitespace-nowrap">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row, i) => (
            <tr key={i} className="border-t border-border align-top">
              {result.columns.map((c) => (
                <td key={c.key} className="px-2 py-1.5">
                  {formatValue(row[c.key], c.format)}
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

function CompactBlock({ result, emptyMessage }: { result: QueryResult; emptyMessage?: React.ReactNode }) {
  if (result.layout === "kv") return <BlockKv result={result} compact emptyMessage={emptyMessage} />;
  // Для сводки таблицы делаем короткий текст с последним значением
  return (
    <div className="text-xs text-muted-foreground">
      {result.empty ? "нет записей" : `${result.rowCount} записей`}
    </div>
  );
}

function getEmptyMessage(blockName: string): React.ReactNode | undefined {
  if (blockName === "Активная подписка") {
    return <span className="text-destructive">Нет подписки</span>;
  }
  return undefined;
}

/* ---------------- панель ---------------- */

function SummaryBlock({ ticketId }: { ticketId: string }) {
  const { data, loading, error, reload } = useExternalData(ticketId, "summary", true);

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" /> Загружаем…
      </div>
    );
  }
  if (error) return <div className="text-xs text-destructive">Ошибка: {error}</div>;
  if (!data || !data.configured) {
    return (
      <div className="text-xs text-muted-foreground">
        {data && !data.tg_id ? "Нет TG ID у тикета." : "БД сервиса не настроена."}
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {data.results.map((r) => (
        <div key={r.name} className="space-y-1">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground/70">{r.name}</div>
          <CompactBlock result={r} emptyMessage={getEmptyMessage(r.name)} />
        </div>
      ))}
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

function ExtendedDialog({ ticketId, open }: {
  ticketId: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data, loading, error, reload } = useExternalData(ticketId, "extended", open);
  return (
    <DialogContent className="w-[95vw] sm:max-w-[1200px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Database className="h-4 w-4" /> Данные из БД сервиса
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-5">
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
              <section key={r.name} className="space-y-2">
                <h3 className="text-sm font-semibold">{r.name}</h3>
                {r.layout === "kv" ? (
                  <BlockKv result={r} emptyMessage={getEmptyMessage(r.name)} />
                ) : (
                  <BlockTable result={r} />
                )}
              </section>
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
