import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Star, Search, Inbox, Clock, MessageSquare, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";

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
};

type MsgMeta = {
  ticket_id: string;
  last_at: string;
  last_sender: string;
  last_body: string;
};

const COLUMNS = [
  { key: "new", title: "Новые", desc: "ждут первого ответа", icon: Inbox },
  { key: "waiting-op", title: "Ждут оператора", desc: "клиент написал последним", icon: Clock },
  { key: "waiting-client", title: "Ждут клиента", desc: "оператор ответил", icon: MessageSquare },
  { key: "closed", title: "Закрытые", desc: "решено", icon: CheckCircle2 },
] as const;

function classify(t: Ticket, meta: MsgMeta | undefined): typeof COLUMNS[number]["key"] {
  if (t.status === "closed") return "closed";
  if (!t.first_response_at) return "new";
  if (meta?.last_sender === "operator") return "waiting-client";
  return "waiting-op";
}

function TicketsBoard() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [metas, setMetas] = useState<Record<string, MsgMeta>>({});
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data: ts } = await supabase
        .from("support_tickets")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(500);
      if (cancelled) return;
      const list = (ts ?? []) as Ticket[];
      setTickets(list);
      if (list.length === 0) {
        setMetas({});
        return;
      }
      const ids = list.map((t) => t.id);
      const { data: msgs } = await supabase
        .from("support_messages")
        .select("ticket_id,sender,body,created_at")
        .in("ticket_id", ids)
        .order("created_at", { ascending: false });
      if (cancelled) return;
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
      setMetas(m);
    };
    load();

    const ch = supabase
      .channel("admin-tickets")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_tickets" },
        () => load(),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "support_messages" },
        () => load(),
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, []);

  const topics = useMemo(() => {
    const s = new Set<string>();
    for (const t of tickets ?? []) if (t.topic) s.add(t.topic);
    return Array.from(s).sort();
  }, [tickets]);

  const filtered = useMemo(() => {
    if (!tickets) return null;
    const lowered = q.trim().toLowerCase();
    return tickets.filter((t) => {
      if (topic !== "all" && (t.topic ?? "") !== topic) return false;
      if (!lowered) return true;
      return (
        t.subject?.toLowerCase().includes(lowered) ||
        t.topic?.toLowerCase().includes(lowered) ||
        t.id.startsWith(lowered) ||
        metas[t.id]?.last_body.toLowerCase().includes(lowered)
      );
    });
  }, [tickets, q, topic, metas]);

  const grouped = useMemo(() => {
    const g: Record<string, Ticket[]> = {
      new: [],
      "waiting-op": [],
      "waiting-client": [],
      closed: [],
    };
    for (const t of filtered ?? []) {
      g[classify(t, metas[t.id])].push(t);
    }
    return g;
  }, [filtered, metas]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Тикеты</h1>
          <p className="text-sm text-muted-foreground">
            {tickets ? `всего ${tickets.length}` : "загрузка…"}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Поиск по теме, тексту, id"
              className="pl-8 h-9 w-72"
            />
          </div>
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">Все темы</option>
            {topics.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const Icon = col.icon;
          const items = grouped[col.key];
          return (
            <div key={col.key} className="rounded-2xl bg-card border border-border flex flex-col min-h-[60vh]">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <h2 className="font-medium text-sm">{col.title}</h2>
                </div>
                <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">
                  {items.length}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {items.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">пусто</p>
                ) : (
                  items.map((t) => (
                    <TicketCard key={t.id} ticket={t} meta={metas[t.id]} />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TicketCard({ ticket, meta }: { ticket: Ticket; meta: MsgMeta | undefined }) {
  const last = meta?.last_at ?? ticket.updated_at;
  return (
    <Link
      to="/admin/tickets/$id"
      params={{ id: ticket.id }}
      className={cn(
        "block rounded-xl bg-background border border-border p-3 hover:border-primary/40 hover:shadow-sm transition-all",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm truncate">
            {ticket.subject || ticket.topic || "Без темы"}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
            #{ticket.id.slice(0, 8)}
          </div>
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
      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
        {ticket.topic && (
          <Badge variant="outline" className="text-[10px] font-normal">
            {ticket.topic}
          </Badge>
        )}
        <span className="ml-auto">
          {formatDistanceToNow(new Date(last), { addSuffix: true, locale: ru })}
        </span>
      </div>
    </Link>
  );
}
