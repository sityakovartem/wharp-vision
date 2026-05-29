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
import { Star, Clock, MessageSquare, CheckCircle2, CalendarIcon } from "lucide-react";
import { format, subDays, startOfDay, endOfDay, differenceInCalendarDays, eachDayOfInterval } from "date-fns";
import { ru } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { DateRange } from "react-day-picker";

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
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [range, setRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 13),
    to: new Date(),
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("support_tickets")
        .select("id,topic,status,created_at,closed_at,first_response_at,rating")
        .order("created_at", { ascending: false })
        .limit(2000);
      if (!cancelled) setTickets((data ?? []) as Ticket[]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!tickets) return null;
    if (!range?.from) return tickets;
    const from = startOfDay(range.from).getTime();
    const to = endOfDay(range.to ?? range.from).getTime();
    return tickets.filter((t) => {
      const c = new Date(t.created_at).getTime();
      return c >= from && c <= to;
    });
  }, [tickets, range]);

  const summary = useMemo(() => {
    if (!filtered) return null;
    const list = filtered;
    const total = list.length;
    const open = list.filter((t) => t.status === "open").length;
    const closed = list.filter((t) => t.status === "closed").length;

    const responseMins: number[] = [];
    const resolutionMins: number[] = [];
    for (const t of tickets) {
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

    const ratings = tickets.filter((t) => t.rating).map((t) => t.rating!);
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
  }, [tickets]);

  const daily = useMemo(() => {
    if (!tickets) return [];
    const days = 14;
    const map = new Map<string, { date: string; opened: number; closed: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = format(subDays(new Date(), i), "yyyy-MM-dd");
      map.set(d, { date: format(subDays(new Date(), i), "dd.MM"), opened: 0, closed: 0 });
    }
    const since = startOfDay(subDays(new Date(), days - 1)).getTime();
    for (const t of tickets) {
      const c = new Date(t.created_at);
      if (c.getTime() >= since) {
        const k = format(c, "yyyy-MM-dd");
        const row = map.get(k);
        if (row) row.opened += 1;
      }
      if (t.closed_at) {
        const cc = new Date(t.closed_at);
        if (cc.getTime() >= since) {
          const k = format(cc, "yyyy-MM-dd");
          const row = map.get(k);
          if (row) row.closed += 1;
        }
      }
    }
    return Array.from(map.values());
  }, [tickets]);

  const byTopic = useMemo(() => {
    if (!tickets) return [];
    const m = new Map<string, number>();
    for (const t of tickets) {
      const k = t.topic || "Без темы";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return Array.from(m.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [tickets]);

  const ratingDist = useMemo(() => {
    if (!tickets) return [];
    const buckets = [1, 2, 3, 4, 5].map((n) => ({ rating: `${n}★`, count: 0 }));
    for (const t of tickets) {
      if (t.rating && t.rating >= 1 && t.rating <= 5) buckets[t.rating - 1].count += 1;
    }
    return buckets;
  }, [tickets]);

  if (!summary) return <p className="text-muted-foreground">Загрузка…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Статистика</h1>
        <p className="text-sm text-muted-foreground">всего обращений: {summary.total}</p>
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
        <Card title="Обращения за 14 дней">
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
