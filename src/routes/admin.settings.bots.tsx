import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Bot, Key, Users, Globe, Loader2, Save, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listBots, saveBotToken, type BotInfo } from "@/lib/bots.functions";
import { setupTelegramWebhook } from "@/lib/telegram-setup.functions";

export const Route = createFileRoute("/admin/settings/bots")({
  component: BotsPage,
});

function BotsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [bots, setBots] = useState<BotInfo[] | null>(null);
  const fetchBots = useServerFn(listBots);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return setIsAdmin(false);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      setIsAdmin((roles ?? []).some((r) => r.role === "admin"));
    })();
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetchBots();
      setBots(r);
    } catch (e) {
      toast.error("Не удалось загрузить");
      console.error(e);
    }
  }, [fetchBots]);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (isAdmin === null) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md text-center mx-auto py-20 space-y-2">
        <h1 className="text-xl font-semibold">Нет доступа</h1>
        <p className="text-muted-foreground text-sm">
          Раздел доступен только администраторам.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Bot className="h-6 w-6" /> Telegram-боты
          </h1>
          <p className="text-sm text-muted-foreground">
            Токены ботов и регистрация webhook. Подписчики используются для будущих рассылок.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-1.5">
          <RefreshCw className="h-4 w-4" />
          Обновить
        </Button>
      </div>

      {bots === null ? (
        <div className="grid place-items-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <ul className="space-y-4">
          {bots.map((b) => (
            <BotCard key={b.bot} info={b} onSaved={load} />
          ))}
        </ul>
      )}
    </div>
  );
}

const BOT_TITLE: Record<string, string> = {
  horda: "Хорда ВПН",
  hit: "HitVPN",
};

function BotCard({ info, onSaved }: { info: BotInfo; onSaved: () => void }) {
  const save = useServerFn(saveBotToken);
  const setupWebhook = useServerFn(setupTelegramWebhook);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [hookBusy, setHookBusy] = useState(false);
  const [hookInfo, setHookInfo] = useState<string | null>(null);

  const onSave = async () => {
    if (!token.trim()) {
      toast.error("Введите токен");
      return;
    }
    setBusy(true);
    try {
      await save({ data: { bot: info.bot, token: token.trim() } });
      toast.success("Токен сохранён");
      setToken("");
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const onSetupHook = async () => {
    setHookBusy(true);
    setHookInfo(null);
    try {
      const r = await setupWebhook({ data: { bot: info.bot } });
      if (r.ok) {
        toast.success("Webhook зарегистрирован");
        setHookInfo(`URL: ${r.webhookUrl}`);
      } else {
        toast.error(`Ошибка ${r.status}`);
        setHookInfo(JSON.stringify(r.body));
      }
    } catch (e) {
      toast.error("Не удалось зарегистрировать");
      setHookInfo(String(e));
    } finally {
      setHookBusy(false);
    }
  };

  return (
    <li className="rounded-2xl bg-card border border-border p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold">{BOT_TITLE[info.bot] ?? info.bot}</h2>
            <Badge variant="outline" className="font-mono text-[10px]">@{info.bot}</Badge>
            {info.hasToken ? (
              <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30">
                токен установлен
              </Badge>
            ) : (
              <Badge variant="destructive">токен не задан</Badge>
            )}
          </div>
          {info.tokenPreview && (
            <p className="text-xs text-muted-foreground mt-1 font-mono">
              {info.tokenPreview}
              {info.updatedAt && (
                <span className="ml-2">
                  обновлён {new Date(info.updatedAt).toLocaleString("ru-RU")}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0">
          <span className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <strong className="text-foreground text-sm">{info.subscribers.toLocaleString("ru-RU")}</strong>
            подписчиков
          </span>
          {info.blocked > 0 && (
            <span>
              <strong className="text-foreground">{info.blocked}</strong> заблок.
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Key className="h-3.5 w-3.5" />
          {info.hasToken ? "Заменить токен" : "Установить токен"} (от @BotFather)
        </label>
        <div className="flex gap-2">
          <Input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="123456789:ABCdef…"
            className="font-mono text-xs"
            autoComplete="off"
          />
          <Button onClick={onSave} disabled={busy} className="gap-1.5 shrink-0">
            <Save className="h-4 w-4" />
            Сохранить
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          onClick={onSetupHook}
          disabled={hookBusy || !info.hasToken}
          className="gap-1.5"
        >
          <Globe className="h-4 w-4" />
          {hookBusy ? "…" : "Зарегистрировать webhook"}
        </Button>
        {!info.hasToken && (
          <span className="text-xs text-muted-foreground">сначала задайте токен</span>
        )}
      </div>
      {hookInfo && (
        <pre className="text-[11px] text-muted-foreground whitespace-pre-wrap break-all bg-muted/40 rounded-md p-2">
          {hookInfo}
        </pre>
      )}
    </li>
  );
}
