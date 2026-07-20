import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Star, Clock, MessageSquare, CheckCircle2, CalendarIcon, Users, Activity } from "lucide-react";
import { format, subDays, startOfDay, endOfDay, differenceInCalendarDays, eachDayOfInterval } from "date-fns";
import { ru } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { DateRange } from "react-day-picker";
import { useCurrentService } from "@/hooks/useCurrentService";
import { useServerFn } from "@tanstack/react-start";
import { listUsers, type UserRow } from "@/lib/users.functions";
import { getActivityDaily, type ActivityDailyRow } from "@/lib/activity.functions";


export const Route = createFileRoute("/admin/stats")({
  component: StatsPage,
});

type Ticket = {
  id: string;
  topic: string | null;
  status: string;
  created_at: string;
  closed_at: string | null;
  first_response_at: string | null;
  rating: number | null;
  operator_id: string | null;
  closed_by_kind: string | null;
  closed_by_user_id: string | null;
};

function fmtMinutes(mins: number | null): string {
  if (mins === null || !isFinite(mins)) return "—";
  if (mins < 1) return "<1 мин";
  if (mins < 60) return `${Math.round(mins)} мин`;
  const h = mins / 60;
  if (h < 24) return `${h.toFixed(1)} ч`;
  return `${(h / 24).toFixed(1)} д`;
}

const PIE_COLORS = ["hsl(var(--primary))", "#8b5cf6", "#06b6d4", "#f59e0b", "#10b981", "#ef4444", "#6366f1"];

function StatsPage() {
  const navigate = Route.useNavigate();
  const svc = useCurrentService();
  const fetchUsers = useServerFn(listUsers);
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [operatorId, setOperatorId] = useState<string>("all");
  const [range, setRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 13),
    to: new Date(),
  });

  useEffect(() => {
    if (!svc.ready) return;
    let cancelled = false;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      if (cancelled) return;
      const isAdmin = (roles ?? []).some((r) => r.role === "admin");
      if (!isAdmin) {
        navigate({ to: "/admin", replace: true });
        return;
      }
      setTickets(null);
      const [{ data }, usersData] = await Promise.all([
        supabase
          .from("support_tickets")
          .select("id,topic,status,created_at,closed_at,first_response_at,rating,operator_id,closed_by_kind,closed_by_user_id")
          .eq("service", svc.service)
          .order("created_at", { ascending: false })
          .limit(2000),
        fetchUsers().catch(() => [] as UserRow[]),
      ]);
      if (!cancelled) {
        setTickets((data ?? []) as Ticket[]);
        setUsers(usersData);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, svc.ready, svc.service, fetchUsers]);

  const nameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const u of users) m.set(u.id, (u.display_name && u.display_name.trim()) || u.email);
    return m;
  }, [users]);

  const operatorOptions = useMemo(() => {
    if (!tickets) return [] as { id: string; name: string; count: number }[];
    const counts = new Map<string, number>();
    for (const t of tickets) {
      if (t.operator_id) counts.set(t.operator_id, (counts.get(t.operator_id) ?? 0) + 1);
    }
    // include all admin/operator users with role for this service even if 0 tickets
    for (const u of users) {
      if (u.is_admin || u.operator_services.includes(svc.service as any)) {
        if (!counts.has(u.id)) counts.set(u.id, 0);
      }
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({ id, name: nameById.get(id) ?? id.slice(0, 8), count }))
      .sort((a, b) => b.count - a.count);
  }, [tickets, users, nameById, svc.service]);

  const dateFiltered = useMemo(() => {
    if (!tickets) return null;
    if (!range?.from) return tickets;
    const from = startOfDay(range.from).getTime();
    const to = endOfDay(range.to ?? range.from).getTime();
    return tickets.filter((t) => {
      const c = new Date(t.created_at).getTime();
      return c >= from && c <= to;
    });
  }, [tickets, range]);

  const filtered = useMemo(() => {
    if (!dateFiltered) return null;
    if (operatorId === "all") return dateFiltered;
    if (operatorId === "none") return dateFiltered.filter((t) => !t.operator_id);
    return dateFiltered.filter((t) => t.operator_id === operatorId);
  }, [dateFiltered, operatorId]);

  const perOperator = useMemo(() => {
    if (!dateFiltered) return [] as Array<{
      id: string;
      name: string;
      total: number;
      closed: number;
      avgResponse: number | null;
      avgResolution: number | null;
      avgRating: number | null;
      ratings: number;
    }>;
    const groups = new Map<string, Ticket[]>();
    for (const t of dateFiltered) {
      const key = t.operator_id
        ?? (t.closed_by_kind === "operator" && t.closed_by_user_id ? t.closed_by_user_id : null)
        ?? "__none__";
      const arr = groups.get(key) ?? [];
      arr.push(t);
      groups.set(key, arr);
    }
    // include all staff for this service, even with 0 tickets
    for (const u of users) {
      if (u.is_admin || u.operator_services.includes(svc.service as any)) {
        if (!groups.has(u.id)) groups.set(u.id, []);
      }
    }
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    return Array.from(groups.entries())
      .map(([id, list]) => {
        const responseMins: number[] = [];
        const resolutionMins: number[] = [];
        const ratings: number[] = [];
        let closed = 0;
        for (const t of list) {
          if (t.first_response_at)
            responseMins.push(
              (new Date(t.first_response_at).getTime() - new Date(t.created_at).getTime()) / 60000,
            );
          if (t.closed_at) {
            closed += 1;
            resolutionMins.push(
              (new Date(t.closed_at).getTime() - new Date(t.created_at).getTime()) / 60000,
            );
          }
          if (t.rating) ratings.push(t.rating);
        }
        return {
          id,
          name: id === "__none__" ? "Без оператора" : (nameById.get(id) ?? id.slice(0, 8)),
          total: list.length,
          closed,
          avgResponse: avg(responseMins),
          avgResolution: avg(resolutionMins),
          avgRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
          ratings: ratings.length,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [dateFiltered, nameById, users, svc.service]);


  const summary = useMemo(() => {
    if (!filtered) return null;
    const list = filtered;
    const total = list.length;
    const open = list.filter((t) => t.status === "open").length;
    const closed = list.filter((t) => t.status === "closed").length;

    const responseMins: number[] = [];
    const resolutionMins: number[] = [];
    for (const t of list) {
      if (t.first_response_at) {
        responseMins.push(
          (new Date(t.first_response_at).getTime() - new Date(t.created_at).getTime()) / 60000,
        );
      }
      if (t.closed_at) {
        resolutionMins.push(
          (new Date(t.closed_at).getTime() - new Date(t.created_at).getTime()) / 60000,
        );
      }
    }
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

    const ratings = list.filter((t) => t.rating).map((t) => t.rating!);
    const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;

    return {
      total,
      open,
      closed,
      avgResponse: avg(responseMins),
      avgResolution: avg(resolutionMins),
      avgRating,
      ratingsCount: ratings.length,
    };
  }, [filtered]);

  const daily = useMemo(() => {
    if (!filtered || !range?.from) return [];
    const from = startOfDay(range.from);
    const to = startOfDay(range.to ?? range.from);
    const days = eachDayOfInterval({ start: from, end: to });
    if (days.length > 90) return []; // guard
    const map = new Map<string, { date: string; opened: number; closed: number }>();
    for (const d of days) {
      map.set(format(d, "yyyy-MM-dd"), { date: format(d, "dd.MM"), opened: 0, closed: 0 });
    }
    for (const t of filtered) {
      const k = format(new Date(t.created_at), "yyyy-MM-dd");
      const row = map.get(k);
      if (row) row.opened += 1;
      if (t.closed_at) {
        const kk = format(new Date(t.closed_at), "yyyy-MM-dd");
        const rr = map.get(kk);
        if (rr) rr.closed += 1;
      }
    }
    return Array.from(map.values());
  }, [filtered, range]);

  const byTopic = useMemo(() => {
    if (!filtered) return [];
    const m = new Map<string, number>();
    for (const t of filtered) {
      const k = t.topic || "Без темы";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return Array.from(m.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [filtered]);

  const ratingDist = useMemo(() => {
    if (!filtered) return [];
    const buckets = [1, 2, 3, 4, 5].map((n) => ({ rating: `${n}★`, count: 0 }));
    for (const t of filtered) {
      if (t.rating && t.rating >= 1 && t.rating <= 5) buckets[t.rating - 1].count += 1;
    }
    return buckets;
  }, [filtered]);

  if (!summary) return <p className="text-muted-foreground">Загрузка…</p>;

  const rangeLabel = range?.from
    ? range.to && differenceInCalendarDays(range.to, range.from) !== 0
      ? `${format(range.from, "d MMM", { locale: ru })} — ${format(range.to, "d MMM yyyy", { locale: ru })}`
      : format(range.from, "d MMMM yyyy", { locale: ru })
    : "Выбрать период";

  const presets: { label: string; days: number }[] = [
    { label: "7 дней", days: 7 },
    { label: "14 дней", days: 14 },
    { label: "30 дней", days: 30 },
    { label: "90 дней", days: 90 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Статистика</h1>
          <p className="text-sm text-muted-foreground">всего обращений: {summary.total}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={operatorId} onValueChange={setOperatorId}>
            <SelectTrigger className="h-9 w-[180px] gap-1.5">
              <Users className="h-4 w-4" />
              <SelectValue placeholder="Все сотрудники" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все сотрудники</SelectItem>
              <SelectItem value="none">Без оператора</SelectItem>
              {operatorOptions.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name} {o.count > 0 && `(${o.count})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {presets.map((p) => (
            <Button
              key={p.days}
              variant="outline"
              size="sm"
              onClick={() =>
                setRange({ from: subDays(new Date(), p.days - 1), to: new Date() })
              }
            >
              {p.label}
            </Button>
          ))}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("gap-2", !range && "text-muted-foreground")}>
                <CalendarIcon className="h-4 w-4" />
                {rangeLabel}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="range"
                selected={range}
                onSelect={setRange}
                numberOfMonths={2}
                locale={ru}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>


      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={<MessageSquare className="h-4 w-4" />}
          label="Открыто"
          value={summary.open}
          hint={`${summary.closed} закрыто`}
        />
        <StatCard
          icon={<Clock className="h-4 w-4" />}
          label="Время первого ответа"
          value={fmtMinutes(summary.avgResponse)}
          hint="среднее"
        />
        <StatCard
          icon={<CheckCircle2 className="h-4 w-4" />}
          label="Время решения"
          value={fmtMinutes(summary.avgResolution)}
          hint="от создания до закрытия"
        />
        <StatCard
          icon={<Star className="h-4 w-4 fill-current" />}
          label="Средняя оценка"
          value={summary.avgRating ? summary.avgRating.toFixed(2) : "—"}
          hint={`${summary.ratingsCount} оценок`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Обращения по дням">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="opened" name="открыто" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="closed" name="закрыто" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Распределение оценок">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ratingDist}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="rating" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Топ тем" className="lg:col-span-2">
          {byTopic.length === 0 ? (
            <p className="text-sm text-muted-foreground">Пока нет данных</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={byTopic}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {byTopic.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <ul className="space-y-2">
                {byTopic.map((t, i) => (
                  <li key={t.name} className="flex items-center gap-2 text-sm">
                    <span
                      className="inline-block h-3 w-3 rounded-sm"
                      style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <span className="flex-1 truncate">{t.name}</span>
                    <span className="text-muted-foreground">{t.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <Card title="Разбивка по сотрудникам">
        {perOperator.length === 0 ? (
          <p className="text-sm text-muted-foreground">Пока нет данных</p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="font-medium px-4 sm:px-2 py-2">Сотрудник</th>
                  <th className="font-medium px-2 py-2 text-right">Всего</th>
                  <th className="font-medium px-2 py-2 text-right">Закрыто</th>
                  <th className="font-medium px-2 py-2 text-right">1-й ответ</th>
                  <th className="font-medium px-2 py-2 text-right">Решение</th>
                  <th className="font-medium px-4 sm:px-2 py-2 text-right">Оценка</th>
                </tr>
              </thead>
              <tbody>
                {perOperator.map((r) => (
                  <tr
                    key={r.id}
                    className={cn(
                      "border-b border-border last:border-0 transition-colors cursor-pointer hover:bg-muted/50",
                      operatorId === (r.id === "__none__" ? "none" : r.id) && "bg-muted/40",
                    )}
                    onClick={() =>
                      setOperatorId(r.id === "__none__" ? "none" : r.id)
                    }
                  >
                    <td className="px-4 sm:px-2 py-2 truncate max-w-[220px]">{r.name}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.total}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">{r.closed}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                      {fmtMinutes(r.avgResponse)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                      {fmtMinutes(r.avgResolution)}
                    </td>
                    <td className="px-4 sm:px-2 py-2 text-right tabular-nums">
                      {r.avgRating ? (
                        <span className="inline-flex items-center gap-1">
                          {r.avgRating.toFixed(2)}
                          <Star className="h-3 w-3 fill-current text-amber-500" />
                          <span className="text-xs text-muted-foreground">({r.ratings})</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ActivityByDay nameById={nameById} />
    </div>
  );
}


function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4">
      <div className="flex items-center gap-2 text-muted-foreground text-xs">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function Card({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl bg-card border border-border p-4 ${className ?? ""}`}>
      <h3 className="font-medium text-sm mb-3">{title}</h3>
      {children}
    </div>
  );
}

function ActivityByDay({ nameById }: { nameById: Map<string, string> }) {
  const load = useServerFn(getActivityDaily);
  const [today, setToday] = useState<ActivityDailyRow[] | null>(null);
  const [yesterday, setYesterday] = useState<ActivityDailyRow[] | null>(null);
  const [tab, setTab] = useState<"today" | "yesterday">("today");

  useEffect(() => {
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startYest = new Date(startToday.getTime() - 86400_000);
    const endToday = new Date(startToday.getTime() + 86400_000);

    (async () => {
      try {
        const [t, y] = await Promise.all([
          load({ data: { from: startToday.toISOString(), to: endToday.toISOString() } }),
          load({ data: { from: startYest.toISOString(), to: startToday.toISOString() } }),
        ]);
        setToday(t);
        setYesterday(y);
      } catch {
        setToday([]);
        setYesterday([]);
      }
    })();
  }, [load]);

  const rows = tab === "today" ? today : yesterday;
  const dur = (m: number) => {
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return h ? `${h}ч ${mm}м` : `${mm}м`;
  };

  const totals = (list: ActivityDailyRow[] | null) => {
    if (!list) return { people: 0, minutes: 0, tickets: 0 };
    return {
      people: list.filter((r) => r.minutes_online > 0).length,
      minutes: list.reduce((s, r) => s + r.minutes_online, 0),
      tickets: list.reduce((s, r) => s + r.tickets_closed, 0),
    };
  };
  const tTot = totals(today);
  const yTot = totals(yesterday);
  const activeTot = tab === "today" ? tTot : yTot;
  const maxMin = Math.max(1, ...(rows ?? []).map((r) => r.minutes_online));

  return (
    <div className="rounded-2xl bg-card border border-border p-4 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-medium text-sm flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-500" />
          Активность сотрудников
        </h3>
        <div className="inline-flex rounded-lg bg-muted p-0.5">
          {(["today", "yesterday"] as const).map((k) => {
            const t = k === "today" ? tTot : yTot;
            return (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cn(
                  "px-3 py-1.5 text-xs rounded-md transition-colors flex items-center gap-1.5",
                  tab === k ? "bg-background shadow-sm font-medium" : "text-muted-foreground",
                )}
              >
                {k === "today" ? "Сегодня" : "Вчера"}
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded text-[10px] tabular-nums",
                    tab === k ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-muted-foreground/10",
                  )}
                >
                  {t.people}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary tiles */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-transparent p-3">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            <Users className="h-3.5 w-3.5" /> Онлайн
          </div>
          <div className="text-2xl font-semibold mt-1 tabular-nums">{activeTot.people}</div>
        </div>
        <div className="rounded-xl border border-sky-500/30 bg-gradient-to-br from-sky-500/10 to-transparent p-3">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-sky-600 dark:text-sky-400">
            <Clock className="h-3.5 w-3.5" /> Всего часов
          </div>
          <div className="text-2xl font-semibold mt-1 tabular-nums">
            {(activeTot.minutes / 60).toFixed(1)}
          </div>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-transparent p-3">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-amber-600 dark:text-amber-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Тикетов закрыто
          </div>
          <div className="text-2xl font-semibold mt-1 tabular-nums">{activeTot.tickets}</div>
        </div>
      </div>

      {/* Per-operator cards */}
      {!rows ? (
        <div className="py-6 text-center text-muted-foreground text-sm">Загрузка…</div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">Никто не был онлайн</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {[...rows]
            .sort((a, b) => b.minutes_online - a.minutes_online)
            .map((r) => {
              const name = nameById.get(r.user_id) ?? r.user_id.slice(0, 8);
              const barPct = Math.round((r.minutes_online / maxMin) * 100);
              const initial = name.trim().charAt(0).toUpperCase() || "?";
              const online = r.minutes_online > 0;
              return (
                <div
                  key={r.user_id}
                  className="rounded-xl border border-border bg-muted/20 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "h-9 w-9 rounded-full grid place-items-center text-sm font-semibold text-white shrink-0",
                        online ? "bg-gradient-to-br from-emerald-500 to-sky-500" : "bg-muted-foreground/30",
                      )}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate flex items-center gap-1.5">
                        {name}
                        {online && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-2 tabular-nums">
                        {r.first_seen && (
                          <span className="flex items-center gap-0.5">
                            <Clock className="h-3 w-3 text-sky-500" />
                            {new Date(r.first_seen).toLocaleTimeString("ru-RU", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {" – "}
                            {r.last_seen &&
                              new Date(r.last_seen).toLocaleTimeString("ru-RU", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-semibold tabular-nums leading-tight">
                        {dur(r.minutes_online)}
                      </div>
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-0.5 justify-end">
                        <CheckCircle2 className="h-3 w-3" />
                        {r.tickets_closed}
                      </div>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        online ? "bg-gradient-to-r from-emerald-500 to-sky-500" : "bg-muted-foreground/20",
                      )}
                      style={{ width: `${Math.max(4, barPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );

}
