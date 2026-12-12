import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Search, Inbox, Clock, MessageSquare, CheckCircle2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMskSmart } from "@/lib/time";
import { useCurrentService } from "@/hooks/useCurrentService";
import type { ServiceKey } from "@/lib/services";

export const Route = createFileRoute("/admin/")({
  component: TicketsBoard,
});

type Ticket = {
  id: string;
  subject: string | null;
  topic: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  first_response_at: string | null;
  operator_id: string | null;
  rating: number | null;
  service: ServiceKey;
  ai_handed_off?: boolean | null;
  ai_active?: boolean | null;
};

type MsgMeta = {
  ticket_id: string;
  last_at: string;
  last_sender: string;
  last_body: string;
};

type ColumnKey = "new" | "waiting-op" | "waiting-client" | "closed";

const COLUMNS: Array<{
  key: ColumnKey;
  title: string;
  desc: string;
  icon: typeof Inbox;
  accent: string; // tailwind color class chunk
}> = [
  { key: "new", title: "Новые", desc: "ждут первого ответа", icon: Inbox, accent: "blue" },
  { key: "waiting-op", title: "Ждут оператора", desc: "клиент написал последним", icon: Clock, accent: "amber" },
  { key: "waiting-client", title: "Ждут клиента", desc: "оператор ответил", icon: MessageSquare, accent: "emerald" },
  { key: "closed", title: "Закрытые", desc: "решено", icon: CheckCircle2, accent: "slate" },
];

const COLUMN_STYLES: Record<ColumnKey, { header: string; dot: string; ring: string; card: string; body: string; pattern: string }> = {
  "new": {
    header: "bg-blue-500/10 text-blue-600 dark:text-blue-300",
    dot: "bg-blue-500",
    ring: "ring-blue-500/30",
    card: "border-l-2 border-l-blue-500/70",
    body: "bg-blue-500/5 dark:bg-blue-500/10",
    pattern: "radial-gradient(circle, rgb(59 130 246 / 0.12) 1px, transparent 1px)",
  },
  "waiting-op": {
    header: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    ring: "ring-amber-500/40",
    card: "border-l-2 border-l-amber-500/80",
    body: "bg-amber-500/5 dark:bg-amber-500/10",
    pattern: "radial-gradient(circle, rgb(245 158 11 / 0.14) 1px, transparent 1px)",
  },
  "waiting-client": {
    header: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    ring: "ring-emerald-500/30",
    card: "border-l-2 border-l-emerald-500/60",
    body: "bg-emerald-500/5 dark:bg-emerald-500/10",
    pattern: "radial-gradient(circle, rgb(16 185 129 / 0.12) 1px, transparent 1px)",
  },
  "closed": {
    header: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
    dot: "bg-slate-400",
    ring: "ring-slate-400/30",
    card: "border-l-2 border-l-slate-400/40 opacity-80",
    body: "bg-slate-500/5 dark:bg-slate-500/10",
    pattern: "radial-gradient(circle, rgb(100 116 139 / 0.12) 1px, transparent 1px)",
  },
};


function classify(t: Ticket, meta: MsgMeta | undefined): ColumnKey {
  if (t.status === "closed") return "closed";
  if (!t.first_response_at) return "new";
  if (meta?.last_sender === "operator") return "waiting-client";
  return "waiting-op";
}

type SortKey = "activity" | "created" | "rating";

function TicketsBoard() {
  const svc = useCurrentService();
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [metas, setMetas] = useState<Record<string, MsgMeta>>({});
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("activity");
  const [refreshing, setRefreshing] = useState(false);
  const [meId, setMeId] = useState<string | null>(null);
  const [canSeeAll, setCanSeeAll] = useState(false);
  const [mobileColumn, setMobileColumn] = useState<ColumnKey>("new");

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? null;
      setMeId(uid);
      if (!uid) {
        setCanSeeAll(false);
        return;
      }
      const [{ data: roles }, { data: flags }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.from("user_flags").select("is_senior").eq("user_id", uid).maybeSingle(),
      ]);
      const isAdmin = (roles ?? []).some((r) => r.role === "admin");
      const isSenior = !!flags?.is_senior;
      setCanSeeAll(isAdmin || isSenior);
    })();
  }, []);

  const loadSeqRef = useRef(0);
  const load = useCallback(async () => {
    if (!svc.ready) return;
    const seq = ++loadSeqRef.current;
    const { data: ts } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("service", svc.service)
      .order("updated_at", { ascending: false })
      .limit(500);
    if (seq !== loadSeqRef.current) return;
    const list = (ts ?? []) as Ticket[];
    if (list.length === 0) {
      setTickets(list);
      setMetas({});
      return;
    }
    const ids = list.map((t) => t.id);
    const { data: msgs } = await supabase
      .from("support_messages")
      .select("ticket_id,sender,body,created_at")
      .in("ticket_id", ids)
      .order("created_at", { ascending: false });
    if (seq !== loadSeqRef.current) return;
    const m: Record<string, MsgMeta> = {};
    for (const row of msgs ?? []) {
      const tid = row.ticket_id as string;
      if (!m[tid]) {
        m[tid] = {
          ticket_id: tid,
          last_at: row.created_at as string,
          last_sender: row.sender as string,
          last_body: (row.body as string) ?? "",
        };
      }
    }
    // batch: обновляем оба стейта одновременно, чтобы классификация не мигала
    setTickets(list);
    setMetas(m);
  }, [svc.ready, svc.service]);

  // Дебаунс-коалесcинг вспышек событий realtime + мгновенный первый вызов
  const scheduleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleLoad = useCallback(() => {
    if (scheduleRef.current) return;
    scheduleRef.current = setTimeout(() => {
      scheduleRef.current = null;
      load();
    }, 150);
  }, [load]);

  useEffect(() => {
    load();
    const ch = supabase
      .channel("admin-tickets")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_tickets" },
        () => scheduleLoad(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_messages" },
        () => scheduleLoad(),
      )
      .subscribe();

    // Fallback-поллинг на случай, если realtime подвис/отвалился
    const poll = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      load();
    }, 10000);

    // Мгновенный рефреш при возврате во вкладку/фокусе окна
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    const onFocus = () => load();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("focus", onFocus);
    }

    return () => {
      supabase.removeChannel(ch);
      clearInterval(poll);
      if (scheduleRef.current) clearTimeout(scheduleRef.current);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("focus", onFocus);
      }
    };
  }, [load, scheduleLoad]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const topics = useMemo(() => {
    const s = new Set<string>();
    for (const t of tickets ?? []) if (t.topic) s.add(t.topic);
    return Array.from(s).sort();
  }, [tickets]);

  const filtered = useMemo(() => {
    if (!tickets) return null;
    const lowered = q.trim().toLowerCase();
    const result = tickets.filter((t) => {
      // регулярный оператор видит только свободные и свои тикеты (закрытые видны всем со стороны сервиса)
      if (!canSeeAll && t.status !== "closed" && t.operator_id && t.operator_id !== meId) {
        return false;
      }
      if (topic !== "all" && (t.topic ?? "") !== topic) return false;
      if (!lowered) return true;
      return (
        t.subject?.toLowerCase().includes(lowered) ||
        t.topic?.toLowerCase().includes(lowered) ||
        t.id.startsWith(lowered) ||
        metas[t.id]?.last_body.toLowerCase().includes(lowered)
      );
    });
    const sorted = [...result];
    if (sort === "activity") {
      sorted.sort((a, b) => {
        const aT = metas[a.id]?.last_at ?? a.updated_at;
        const bT = metas[b.id]?.last_at ?? b.updated_at;
        return bT.localeCompare(aT);
      });
    } else if (sort === "created") {
      sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    } else if (sort === "rating") {
      sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    }
    return sorted;
  }, [tickets, q, topic, metas, sort, meId, canSeeAll]);

  const grouped = useMemo(() => {
    const g: Record<ColumnKey, Ticket[]> = {
      "new": [],
      "waiting-op": [],
      "waiting-client": [],
      "closed": [],
    };
    for (const t of filtered ?? []) {
      g[classify(t, metas[t.id])].push(t);
    }
    return g;
  }, [filtered, metas]);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Тикеты</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {tickets ? `всего ${tickets.length}` : "загрузка…"}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={refreshing}
          className="gap-1.5 h-9 ml-auto sm:ml-0"
          aria-label="Обновить"
        >
          <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
          <span className="hidden sm:inline">Обновить</span>
        </Button>
        <div className="flex w-full sm:w-auto sm:ml-auto items-center gap-2 flex-wrap">
          <div className="relative flex-1 sm:flex-initial min-w-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Поиск"
              className="pl-8 h-9 w-full sm:w-72"
            />
          </div>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 sm:px-3 text-sm min-w-0 flex-1 sm:flex-initial"
            aria-label="Тема"
          >
            <option value="all">Все темы</option>
            {topics.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 rounded-md border border-input bg-background px-2 sm:px-3 text-sm min-w-0 flex-1 sm:flex-initial"
            aria-label="Сортировка"
          >
            <option value="activity">По активности</option>
            <option value="created">По дате</option>
            <option value="rating">По оценке</option>
          </select>
        </div>
      </div>

      {/* mobile: column tabs */}
      <div className="md:hidden">
        <div className="flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 sm:-mx-6 sm:px-6">
          {COLUMNS.map((col) => {
            const Icon = col.icon;
            const active = mobileColumn === col.key;
            const count = grouped[col.key].length;
            return (
              <button
                key={col.key}
                onClick={() => setMobileColumn(col.key)}
                className={cn(
                  "flex items-center gap-2 shrink-0 rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border text-muted-foreground hover:border-primary/50"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{col.title}</span>
                <span className="ml-1 rounded-full bg-background/70 px-1.5 py-0.5 text-xs shrink-0">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        <ColumnPanel
          col={COLUMNS.find((c) => c.key === mobileColumn) ?? COLUMNS[0]}
          items={grouped[mobileColumn]}
          metas={metas}
          service={svc.service}
          variant="mobile"
        />
      </div>

      {/* desktop: kanban grid — каждая колонка скроллится независимо */}
      <div className="hidden md:grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 h-[calc(100vh-200px)]">
        {COLUMNS.map((col) => (
          <ColumnPanel
            key={col.key}
            col={col}
            items={grouped[col.key]}
            metas={metas}
            service={svc.service}
            variant="desktop"
          />
        ))}
      </div>
    </div>
  );
}

function ColumnPanel({
  col,
  items,
  metas,
  service,
  variant,
}: {
  col: typeof COLUMNS[number];
  items: Ticket[];
  metas: Record<string, MsgMeta>;
  service: ServiceKey;
  variant: "desktop" | "mobile";
}) {
  const Icon = col.icon;
  const styles = COLUMN_STYLES[col.key];
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const storageKey = `kanban-scroll:${service}:${col.key}`;

  // Restore scroll position on mount / column change.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof window === "undefined") return;
    const saved = window.sessionStorage.getItem(storageKey);
    if (saved) {
      const y = parseInt(saved, 10);
      if (!Number.isNaN(y)) {
        requestAnimationFrame(() => {
          if (scrollRef.current) scrollRef.current.scrollTop = y;
        });
      }
    }
  }, [storageKey, items.length]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el || typeof window === "undefined") return;
    window.sessionStorage.setItem(storageKey, String(el.scrollTop));
  };

  return (
    <div
      className={cn(
        "rounded-2xl bg-card border border-border flex flex-col overflow-hidden",
        variant === "desktop" ? "h-full min-h-0" : "min-h-[200px] h-[calc(100vh-260px)]",
      )}
    >
      <div className={cn("flex items-center justify-between px-3 sm:px-4 py-2.5 sm:py-3 border-b border-border shrink-0", styles.header)}>
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn("h-2 w-2 rounded-full shrink-0", styles.dot)} aria-hidden />
          <Icon className="h-4 w-4 shrink-0" />
          <h2 className="font-medium text-sm truncate">{col.title}</h2>
        </div>
        <span className="text-xs font-semibold bg-background/70 rounded-full px-2 py-0.5 shrink-0">
          {items.length}
        </span>
      </div>
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className={cn("flex-1 min-h-0 overflow-y-auto p-2 space-y-2", styles.body)}
        style={{ backgroundImage: styles.pattern, backgroundSize: "14px 14px" }}
      >
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-8">пусто</p>
        ) : (
          items.map((t) => (
            <TicketCard
              key={t.id}
              ticket={t}
              meta={metas[t.id]}
              cardClass={styles.card}
            />
          ))
        )}
      </div>
    </div>
  );
}

function TicketCard({
  ticket,
  meta,
  cardClass,
}: {
  ticket: Ticket;
  meta: MsgMeta | undefined;
  cardClass: string;
}) {
  const last = meta?.last_at ?? ticket.updated_at;
  return (
    <Link
      to="/admin/tickets/$id"
      params={{ id: ticket.id }}
      className={cn(
        "block rounded-xl bg-surface-elevated border border-border/80 p-3 shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all",
        cardClass,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm truncate">
            {ticket.topic || ticket.subject || "Без темы"}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
            #{ticket.id.slice(0, 8)}
          </div>
          {ticket.ai_active && !ticket.ai_handed_off && (
            <Badge variant="outline" className="mt-1 text-[10px] py-0 border-violet-500/50 text-violet-600 dark:text-violet-300">
              Отвечает ИИ
            </Badge>
          )}
          {ticket.ai_handed_off && (
            <Badge variant="outline" className="mt-1 text-[10px] py-0 border-amber-500/50 text-amber-600 dark:text-amber-300">
              После общения с ИИ
            </Badge>
          )}
        </div>
        {ticket.rating ? (
          <Badge variant="secondary" className="gap-0.5 shrink-0">
            <Star className="h-3 w-3 fill-current" />
            {ticket.rating}
          </Badge>
        ) : null}
      </div>
      {meta?.last_body && (
        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
          {meta.last_sender === "operator" ? "↗ " : "↙ "}
          {meta.last_body}
        </p>
      )}
      <div className="mt-2 flex items-center justify-end text-[11px] text-muted-foreground">
        <span className="tabular-nums">{formatMskSmart(last)}</span>
      </div>
    </Link>
  );
}
