import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Database, Save, Eraser, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { SERVICES, SERVICE_LABELS, type ServiceKey } from "@/lib/services";
import {
  listServiceDbConfigs,
  saveServiceDbConfig,
  deleteServiceDbConfig,
  testServiceDbConfig,
  type ServiceDbConfigDto,
} from "@/lib/external-db.functions";

export const Route = createFileRoute("/admin/settings/databases")({
  component: DatabasesSettings,
});

type LocalState = {
  dsn: string;
  enabled: boolean;
  note: string;
  saving: boolean;
  testing: boolean;
  deleting: boolean;
};

const TEST_TIMEOUT_MS = 15_000;

function withTestTimeout<T>(promise: Promise<T>, ms = TEST_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`БД не ответила за ${ms / 1000} сек.`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function makeEmpty(): LocalState {
  return { dsn: "", enabled: true, note: "", saving: false, testing: false, deleting: false };
}

function DatabasesSettings() {
  const list = useServerFn(listServiceDbConfigs);
  const save = useServerFn(saveServiceDbConfig);
  const del = useServerFn(deleteServiceDbConfig);
  const test = useServerFn(testServiceDbConfig);

  const [configs, setConfigs] = useState<ServiceDbConfigDto[] | null>(null);
  const [local, setLocal] = useState<Record<ServiceKey, LocalState>>(() => {
    const acc = {} as Record<ServiceKey, LocalState>;
    for (const s of SERVICES) acc[s] = makeEmpty();
    return acc;
  });

  const load = async () => {
    try {
      const rows = await list();
      setConfigs(rows);
      setLocal((prev) => {
        const next = { ...prev };
        for (const r of rows) {
          next[r.service] = {
            ...next[r.service],
            enabled: r.enabled,
            note: r.note ?? "",
            dsn: "", // никогда не показываем текущий dsn — только маска
          };
        }
        return next;
      });
    } catch (e: any) {
      toast.error(e?.message || "Не удалось загрузить");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const byService = useMemo(() => {
    const m = new Map<ServiceKey, ServiceDbConfigDto>();
    for (const c of configs ?? []) m.set(c.service, c);
    return m;
  }, [configs]);

  if (!configs) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <p>
          Подключение к внешним БД сервисов для операторов. Данные подтягиваются по <code>telegram_user_id</code> клиента.
          На каждый запрос открывается ровно одно короткое соединение — БД не перегружается.
        </p>
        <p className="mt-1">
          Строка подключения — стандартный DSN PostgreSQL:
          {" "}
          <code>postgresql://readonly_user:password@host:5432/dbname?sslmode=require</code>.
          Пользователь должен быть <b>read-only</b>.
        </p>
      </div>

      <div className="grid gap-3">
        {SERVICES.map((s) => {
          const cfg = byService.get(s);
          const st = local[s];
          const update = (patch: Partial<LocalState>) =>
            setLocal((prev) => ({ ...prev, [s]: { ...prev[s], ...patch } }));

          const onSave = async () => {
            update({ saving: true });
            try {
              await save({
                data: {
                  service: s,
                  dsn: st.dsn.trim() ? st.dsn.trim() : undefined,
                  enabled: st.enabled,
                  note: st.note,
                },
              });
              toast.success("Сохранено");
              update({ dsn: "" });
              await load();
            } catch (e: any) {
              toast.error(e?.message || "Ошибка");
            } finally {
              update({ saving: false });
            }
          };

          const onTest = async () => {
            update({ testing: true });
            try {
              const res = await withTestTimeout(
                test({ data: { service: s, dsn: st.dsn.trim() || undefined } }),
              );
              if (res.ok) toast.success("Соединение установлено");
              else toast.error(`Ошибка: ${res.error}`);
            } catch (e: any) {
              toast.error(e?.message || "Ошибка");
            } finally {
              update({ testing: false });
            }
          };

          const onDelete = async () => {
            if (!confirm(`Удалить конфигурацию БД для ${SERVICE_LABELS[s]}?`)) return;
            update({ deleting: true });
            try {
              await del({ data: { service: s } });
              toast.success("Удалено");
              await load();
            } catch (e: any) {
              toast.error(e?.message || "Ошибка");
            } finally {
              update({ deleting: false });
            }
          };

          return (
            <div
              key={s}
              className="rounded-2xl border border-border bg-card p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{SERVICE_LABELS[s]}</span>
                  {cfg?.has_dsn ? (
                    <Badge variant={cfg.enabled ? "default" : "secondary"}>
                      {cfg.enabled ? "подключено" : "выключено"}
                    </Badge>
                  ) : (
                    <Badge variant="outline">не настроено</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>Включено</span>
                  <Switch
                    checked={st.enabled}
                    onCheckedChange={async (v) => {
                      update({ enabled: v });
                      if (!cfg?.has_dsn) return;
                      try {
                        await save({ data: { service: s, enabled: v } });
                        toast.success(v ? "Включено" : "Выключено");
                        await load();
                      } catch (e: any) {
                        update({ enabled: !v });
                        toast.error(e?.message || "Ошибка");
                      }
                    }}
                    disabled={!cfg?.has_dsn}
                  />
                </div>
              </div>

              {cfg?.has_dsn && (
                <div className="text-xs text-muted-foreground">
                  Текущая: <code className="font-mono">{cfg.dsn_masked}</code>
                </div>
              )}

              <div className="grid gap-2">
                <label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Строка подключения {cfg?.has_dsn ? "(оставьте пустым, чтобы не менять)" : ""}
                </label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  spellCheck={false}
                  placeholder="postgresql://readonly:pass@host:5432/db?sslmode=require"
                  value={st.dsn}
                  onChange={(e) => update({ dsn: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <label className="text-xs uppercase tracking-wider text-muted-foreground">
                  Заметка
                </label>
                <Textarea
                  rows={2}
                  value={st.note}
                  placeholder="Например: реплика prod, хост db-ro.internal"
                  onChange={(e) => update({ note: e.target.value })}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={onSave} disabled={st.saving} size="sm">
                  {st.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Сохранить
                </Button>
                <Button
                  onClick={onTest}
                  disabled={st.testing || (!st.dsn.trim() && !cfg?.has_dsn)}
                  size="sm"
                  variant="outline"
                >
                  {st.testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                  Проверить
                </Button>
                {cfg?.has_dsn && (
                  <Button
                    onClick={onDelete}
                    disabled={st.deleting}
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                  >
                    {st.deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eraser className="h-4 w-4" />}
                    Удалить
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
