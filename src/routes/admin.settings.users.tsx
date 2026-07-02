import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2, KeyRound, Save, Shield, Loader2, Eye, EyeOff, Copy, User as UserIcon, History, Clock, Globe, Smartphone, Monitor, Tablet, Crown } from "lucide-react";
import { SERVICES, SERVICE_LABELS, type ServiceKey } from "@/lib/services";
import {
  listUsers,
  createUserAccount,
  setUserRoles,
  setUserName,
  resetUserPassword,
  deleteUserAccount,
  setUserSenior,
  type UserRow,
} from "@/lib/users.functions";
import { getUserActivity, type UserSession } from "@/lib/activity.functions";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/settings/users")({
  component: UsersPage,
});

function UsersPage() {
  const list = useServerFn(listUsers);
  const create = useServerFn(createUserAccount);
  const setRoles = useServerFn(setUserRoles);
  const setName = useServerFn(setUserName);
  const resetPwd = useServerFn(resetUserPassword);
  const del = useServerFn(deleteUserAccount);
  const setSenior = useServerFn(setUserSenior);

  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [openCreate, setOpenCreate] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        setAllowed(false);
        return;
      }
      setMeId(u.user.id);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      setAllowed((roles ?? []).some((r) => r.role === "admin"));
    })();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await list();
      setUsers(rows);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  }, [list]);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  if (allowed === null) {
    return (
      <div className="grid place-items-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!allowed) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold">Пользователи</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Доступно только администраторам.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-4">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">
          Учётки операторов и администраторов. Логин и пароль видны только администраторам.
        </p>
        <Button size="sm" onClick={() => setOpenCreate(true)} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Новый пользователь</span>
        </Button>
      </header>

      {loading || users === null ? (
        <div className="grid place-items-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : users.length === 0 ? (
        <p className="text-sm text-muted-foreground">Пока никого нет</p>
      ) : (
        <ul className="space-y-2">
          {users.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              isMe={u.id === meId}
              onSaveServices={async (services) => {
                try {
                  await setRoles({ data: { user_id: u.id, is_admin: u.is_admin, operator_services: services } });
                  toast.success("Сервисы обновлены");
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
              onSaveName={async (name) => {
                try {
                  await setName({ data: { user_id: u.id, name } });
                  toast.success("Имя обновлено");
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
              onResetPassword={async (password) => {
                try {
                  await resetPwd({ data: { user_id: u.id, password } });
                  toast.success("Пароль обновлён");
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
              onDelete={async () => {
                if (!confirm(`Удалить пользователя ${u.email}?`)) return;
                try {
                  await del({ data: { user_id: u.id } });
                  toast.success("Удалён");
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
              onToggleSenior={async (v) => {
                try {
                  await setSenior({ data: { user_id: u.id, is_senior: v } });
                  toast.success(v ? "Назначен старшим оператором" : "Статус старшего снят");
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
            />
          ))}
        </ul>
      )}

      <CreateDialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        onCreate={async (payload) => {
          await create({ data: payload });
          toast.success("Пользователь создан");
          setOpenCreate(false);
          load();
        }}
      />
    </div>
  );
}

function UserCard({
  user,
  isMe,
  onSaveServices,
  onSaveName,
  onResetPassword,
  onDelete,
  onToggleSenior,
}: {
  user: UserRow;
  isMe: boolean;
  onSaveServices: (services: ServiceKey[]) => Promise<void>;
  onSaveName: (name: string) => Promise<void>;
  onResetPassword: (pw: string) => Promise<void>;
  onDelete: () => Promise<void>;
  onToggleSenior: (v: boolean) => Promise<void>;
}) {
  const [services, setServices] = useState<ServiceKey[]>(user.operator_services);
  const [name, setName] = useState(user.display_name ?? "");
  const [saving, setSaving] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    setServices(user.operator_services);
  }, [user.operator_services]);
  useEffect(() => {
    setName(user.display_name ?? "");
  }, [user.display_name]);

  const isAdmin = user.is_admin;
  const servicesDirty =
    services.slice().sort().join(",") !==
    user.operator_services.slice().sort().join(",");
  const nameDirty = name.trim() !== (user.display_name ?? "");

  const toggleService = (s: ServiceKey) => {
    setServices((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} скопирован`);
    } catch {
      toast.error("Не удалось скопировать");
    }
  };

  return (
    <li className="rounded-2xl bg-card border border-border p-3 sm:p-4 space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0 space-y-1.5">
          <div className="font-medium truncate flex items-center gap-2 flex-wrap">
            <span className="truncate">{user.display_name || user.email}</span>
            {isMe && (
              <Badge variant="outline" className="text-[10px] shrink-0">вы</Badge>
            )}
            <Badge
              variant="outline"
              className={`text-[10px] shrink-0 gap-1 ${
                isAdmin
                  ? "border-amber-500/40 text-amber-700 bg-amber-500/10"
                  : "border-sky-500/40 text-sky-700 bg-sky-500/10"
              }`}
            >
              {isAdmin ? <Shield className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
              {isAdmin ? "администратор" : "оператор"}
            </Badge>
            {!isAdmin && user.is_senior && (
              <Badge
                variant="outline"
                className="text-[10px] shrink-0 gap-1 border-amber-500/40 text-amber-700 bg-amber-500/10"
              >
                <Crown className="h-3 w-3" />
                старший
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-xs items-center">
            <span className="text-muted-foreground">Логин:</span>
            <span className="flex items-center gap-1 min-w-0">
              <span className="font-mono truncate">{user.email}</span>
              <button
                type="button"
                onClick={() => copy(user.email, "Логин")}
                className="shrink-0 p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Скопировать логин"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </span>
            <span className="text-muted-foreground">Пароль:</span>
            <span className="flex items-center gap-1 min-w-0">
              {user.password ? (
                <>
                  <span className="font-mono truncate">
                    {showPw ? user.password : "•".repeat(Math.min(user.password.length, 10))}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="shrink-0 p-0.5 text-muted-foreground hover:text-foreground"
                    aria-label={showPw ? "Скрыть" : "Показать"}
                  >
                    {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(user.password!, "Пароль")}
                    className="shrink-0 p-0.5 text-muted-foreground hover:text-foreground"
                    aria-label="Скопировать пароль"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <span className="text-muted-foreground italic">не сохранён — сбросьте пароль</span>
              )}
            </span>
          </div>
          <div className="text-[11px] text-muted-foreground">
            Последний вход:{" "}
            {user.last_sign_in_at
              ? new Date(user.last_sign_in_at).toLocaleString("ru-RU")
              : "—"}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setPwOpen(true)}
            className="gap-1.5"
          >
            <KeyRound className="h-4 w-4" />
            <span className="hidden sm:inline">Сбросить</span>
          </Button>
          {!isMe && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onDelete}
              className="gap-1.5 text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-xs text-muted-foreground">Имя</div>
        <div className="flex gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например, Иван"
            className="h-9"
          />
          {nameDirty && (
            <Button
              size="sm"
              disabled={savingName}
              onClick={async () => {
                setSavingName(true);
                try {
                  await onSaveName(name.trim());
                } finally {
                  setSavingName(false);
                }
              }}
              className="gap-1.5"
            >
              <Save className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {!isAdmin && (
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">Сервисы оператора</div>
          <div className="flex flex-wrap gap-1.5">
            {SERVICES.map((s) => {
              const active = services.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleService(s)}
                  className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {SERVICE_LABELS[s]}
                </button>
              );
            })}
          </div>
          {servicesDirty && (
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={saving || services.length === 0}
                onClick={async () => {
                  setSaving(true);
                  try {
                    await onSaveServices(services);
                  } finally {
                    setSaving(false);
                  }
                }}
                className="gap-1.5"
              >
                <Save className="h-4 w-4" /> Сохранить
              </Button>
            </div>
          )}
        </div>
      )}

      {!isAdmin && (
        <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
          <div className="min-w-0">
            <div className="text-sm font-medium flex items-center gap-1.5">
              <Crown className={`h-3.5 w-3.5 ${user.is_senior ? "text-amber-500" : "text-muted-foreground"}`} />
              Старший оператор
            </div>
            <div className="text-[11px] text-muted-foreground">
              Видит и может отвечать в тикетах, закреплённых за другими операторами того же сервиса
            </div>
          </div>
          <Button
            size="sm"
            variant={user.is_senior ? "default" : "outline"}
            onClick={() => onToggleSenior(!user.is_senior)}
            className="shrink-0"
          >
            {user.is_senior ? "Снять" : "Назначить"}
          </Button>
        </div>
      )}

      <ActivityHistory userId={user.id} userName={user.display_name || user.email} />



      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Новый пароль для {user.email}</DialogTitle>
          </DialogHeader>
          <Input
            type="text"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="Минимум 8 символов"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setPwOpen(false)}>
              Отмена
            </Button>
            <Button
              disabled={pw.length < 8}
              onClick={async () => {
                await onResetPassword(pw);
                setPw("");
                setPwOpen(false);
              }}
            >
              Обновить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

function detectDevice(uas: string[]): { label: string; Icon: typeof Smartphone; cls: string } {
  const ua = (uas.find(Boolean) ?? "").toLowerCase();
  if (!ua) return { label: "неизвестно", Icon: Monitor, cls: "bg-muted text-muted-foreground" };
  if (/ipad|tablet|playbook|silk/.test(ua))
    return { label: "планшет", Icon: Tablet, cls: "bg-violet-500/10 text-violet-600 dark:text-violet-400" };
  if (/mobi|iphone|android|phone|ipod|blackberry|opera mini/.test(ua))
    return { label: "смартфон", Icon: Smartphone, cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" };
  return { label: "десктоп", Icon: Monitor, cls: "bg-sky-500/10 text-sky-600 dark:text-sky-400" };
}

function ActivityHistory({ userId, userName }: { userId: string; userName: string }) {
  const load = useServerFn(getUserActivity);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState<UserSession[] | null>(null);

  const openDialog = async () => {
    setOpen(true);
    if (sessions === null) {
      setLoading(true);
      try {
        const r = await load({ data: { user_id: userId, days: 14 } });
        setSessions(r.sessions);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Ошибка");
      } finally {
        setLoading(false);
      }
    }
  };

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  const fmtDay = (iso: string) =>
    new Date(iso).toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "long",
      weekday: "short",
    });
  const dur = (m: number) => {
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return h ? `${h}ч ${mm}м` : `${mm}м`;
  };
  const totalMin = sessions?.reduce((s, x) => s + x.minutes, 0) ?? 0;

  // group by day
  const grouped = (() => {
    if (!sessions) return [];
    const map = new Map<string, UserSession[]>();
    for (const s of sessions) {
      const key = new Date(s.started_at).toISOString().slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  })();

  return (
    <div className="border-t border-border pt-3">
      <Button
        variant="outline"
        size="sm"
        onClick={openDialog}
        className="h-8 gap-1.5 text-xs"
      >
        <History className="h-3.5 w-3.5 text-indigo-500" />
        История активности
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-500" />
              Активность · {userName}
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="py-10 text-center text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin inline" />
            </div>
          ) : !sessions || sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground italic py-6 text-center">
              Нет данных об активности за 14 дней
            </p>
          ) : (
            <div className="space-y-4 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Сессий
                  </div>
                  <div className="text-xl font-semibold mt-0.5">{sessions.length}</div>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <div className="text-[11px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    Всего онлайн
                  </div>
                  <div className="text-xl font-semibold mt-0.5">{dur(totalMin)}</div>
                </div>
              </div>

              {grouped.map(([day, list]) => {
                const dayMin = list.reduce((s, x) => s + x.minutes, 0);
                return (
                  <div key={day} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium capitalize">{fmtDay(day + "T00:00:00")}</span>
                      <span className="text-muted-foreground tabular-nums">{dur(dayMin)}</span>
                    </div>
                    <div className="rounded-lg border border-border divide-y divide-border">
                      {list.map((s, i) => {
                        const device = detectDevice(s.user_agents);
                        return (
                        <div key={i} className="p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-mono tabular-nums flex items-center gap-1.5">
                              <Clock className="h-3 w-3 text-sky-500" />
                              {fmt(s.started_at)} → {fmt(s.ended_at)}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${device.cls}`}>
                                <device.Icon className="h-3 w-3" />
                                {device.label}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                                {dur(s.minutes)}
                              </span>
                            </span>
                          </div>
                          {s.ips.length > 0 && (
                            <div className="text-muted-foreground flex items-center gap-1.5">
                              <Globe className="h-3 w-3 text-amber-500" />
                              <span className="font-mono">{s.ips.join(", ")}</span>
                            </div>
                          )}
                        </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}



function CreateDialog({

  open,
  onOpenChange,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreate: (p: {
    email: string;
    password: string;
    name: string;
    is_admin: boolean;
    operator_services: ServiceKey[];
  }) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [services, setServices] = useState<ServiceKey[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmail("");
      setName("");
      setPw("");
      setIsAdmin(false);
      setServices([]);
    }
  }, [open]);

  const toggleService = (s: ServiceKey) => {
    setServices((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));
  };

  const canSubmit =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    pw.length >= 8 &&
    (isAdmin || services.length > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Новый пользователь</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Имя</div>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Иван"
            />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Email</div>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@wharp.ru"
            />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">
              Пароль (минимум 8)
            </div>
            <Input
              type="text"
              autoComplete="new-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1.5">Роль</div>
            <div className="inline-flex rounded-lg bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setIsAdmin(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors ${
                  isAdmin ? "bg-background shadow-sm font-medium" : "text-muted-foreground"
                }`}
              >
                <Shield className="h-3.5 w-3.5" /> Администратор
              </button>
              <button
                type="button"
                onClick={() => setIsAdmin(false)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors ${
                  !isAdmin ? "bg-background shadow-sm font-medium" : "text-muted-foreground"
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" /> Оператор
              </button>
            </div>
          </div>
          {!isAdmin && (
            <div>
              <div className="text-xs text-muted-foreground mb-1.5">Сервисы оператора</div>
              <div className="flex flex-wrap gap-1.5">
                {SERVICES.map((s) => {
                  const active = services.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleService(s)}
                      className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {SERVICE_LABELS[s]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button
            disabled={!canSubmit || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onCreate({
                  email: email.trim().toLowerCase(),
                  password: pw,
                  name: name.trim(),
                  is_admin: isAdmin,
                  operator_services: isAdmin ? [] : services,
                });
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Ошибка");
              } finally {
                setBusy(false);
              }
            }}
          >
            Создать
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
