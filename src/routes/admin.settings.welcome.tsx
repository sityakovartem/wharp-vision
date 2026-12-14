import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { SERVICES, SERVICE_LABELS, type ServiceKey } from "@/lib/services";

export const Route = createFileRoute("/admin/settings/welcome")({
  component: WelcomeSettings,
});

type Row = { service: string; title: string; body: string };

function WelcomeSettings() {
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("service_welcome")
        .select("service,title,body");
      const map: Record<string, Row> = {};
      for (const s of SERVICES) map[s] = { service: s, title: "", body: "" };
      for (const r of (data ?? []) as Row[]) map[r.service] = r;
      setRows(map);
      setLoading(false);
    })();
  }, []);

  const save = async (svc: ServiceKey) => {
    const r = rows[svc];
    setSavingKey(svc);
    const { error } = await supabase
      .from("service_welcome")
      .upsert(
        { service: svc, title: r.title, body: r.body, updated_at: new Date().toISOString() },
        { onConflict: "service" },
      );
    setSavingKey(null);
    if (error) toast.error("Не удалось сохранить");
    else toast.success(`Сохранено: ${SERVICE_LABELS[svc]}`);
  };

  if (loading) {
    return (
      <div className="grid place-items-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Текст, который видит клиент на веб-странице обращения. Сервис определяется UTM-параметром ссылки: <code>?service=hit</code>, <code>?service=polus</code> и т. д. В Telegram-ботах: ссылка <code>t.me/&lt;бот&gt;?start=wharp</code> создаёт обращение в Wharp.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {SERVICES.map((svc) => {
          const r = rows[svc];
          return (
            <div key={svc} className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold">{SERVICE_LABELS[svc]}</div>
                <code className="text-xs text-muted-foreground">?service={svc}</code>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-muted-foreground">Заголовок</label>
                <Input
                  value={r.title}
                  maxLength={120}
                  onChange={(e) =>
                    setRows((p) => ({ ...p, [svc]: { ...p[svc], title: e.target.value } }))
                  }
                  placeholder="Например: Добро пожаловать в hitvpn"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-muted-foreground">Текст</label>
                <Textarea
                  value={r.body}
                  maxLength={600}
                  rows={4}
                  onChange={(e) =>
                    setRows((p) => ({ ...p, [svc]: { ...p[svc], body: e.target.value } }))
                  }
                  placeholder="Вы попали в чат поддержки…"
                />
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={() => save(svc)} disabled={savingKey === svc} className="gap-1.5">
                  <Save className="h-4 w-4" />
                  {savingKey === svc ? "Сохраняем…" : "Сохранить"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
