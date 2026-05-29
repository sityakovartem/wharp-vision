import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Save, Globe, User as UserIcon } from "lucide-react";
import { useCurrentService } from "@/hooks/useCurrentService";
import { SERVICE_LABELS, type ServiceKey } from "@/lib/services";

export const Route = createFileRoute("/admin/settings")({
  component: SettingsPage,
});

type QuickReply = {
  id: string;
  title: string;
  body: string;
  is_global: boolean;
  created_by: string | null;
  sort_order: number;
  created_at: string;
  service: ServiceKey;
};

function SettingsPage() {
  const svc = useCurrentService();
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [replies, setReplies] = useState<QuickReply[] | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftGlobal, setDraftGlobal] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      setUserId(u.user.id);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      setIsAdmin((roles ?? []).some((r) => r.role === "admin"));
    })();
  }, []);

  const load = useCallback(async () => {
    if (!svc.ready) return;
    const { data } = await supabase
      .from("quick_replies")
      .select("*")
      .eq("service", svc.service)
      .order("is_global", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    setReplies((data ?? []) as QuickReply[]);
  }, [svc.ready, svc.service]);

  useEffect(() => {
    load();
  }, [load]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title || !body) {
      toast.error("Заполните название и текст");
      return;
    }
    if (title.length > 80) {
      toast.error("Слишком длинное название");
      return;
    }
    if (body.length > 4000) {
      toast.error("Слишком длинный текст");
      return;
    }
    setCreating(true);
    const wantGlobal = draftGlobal && isAdmin;
    const { error } = await supabase.from("quick_replies").insert({
      title,
      body,
      is_global: wantGlobal,
      created_by: wantGlobal ? null : userId,
      sort_order: (replies?.length ?? 0) * 10 + 100,
      service: svc.service,
    });
    setCreating(false);
    if (error) {
      toast.error("Не удалось создать");
      return;
    }
    setDraftTitle("");
    setDraftBody("");
    setDraftGlobal(false);
    toast.success("Быстрый ответ добавлен");
    load();
  };


  const onSave = async (r: QuickReply, patch: Partial<QuickReply>) => {
    const { error } = await supabase
      .from("quick_replies")
      .update({
        title: patch.title ?? r.title,
        body: patch.body ?? r.body,
        updated_at: new Date().toISOString(),
      })
      .eq("id", r.id);
    if (error) {
      toast.error("Не удалось сохранить");
      return;
    }
    toast.success("Сохранено");
    load();
  };

  const onDelete = async (r: QuickReply) => {
    if (!confirm(`Удалить «${r.title}»?`)) return;
    const { error } = await supabase.from("quick_replies").delete().eq("id", r.id);
    if (error) {
      toast.error("Не удалось удалить");
      return;
    }
    toast.success("Удалено");
    load();
  };

  const canEdit = (_r: QuickReply) => !!userId;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Настройки</h1>
        <p className="text-sm text-muted-foreground">
          Быстрые ответы оператора для сервиса{" "}
          <span className="font-medium text-foreground">{SERVICE_LABELS[svc.service]}</span>.
          Общие видят все операторы этого сервиса, личные — только вы.
        </p>
      </div>

      <section className="rounded-2xl bg-card border border-border p-4 space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Новый быстрый ответ
        </h2>
        <form onSubmit={onCreate} className="space-y-3">
          <Input
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Название (например: Инструкция по подключению)"
            maxLength={80}
          />
          <Textarea
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Текст сообщения, которое будет отправлено клиенту"
            rows={4}
            maxLength={4000}
          />
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {isAdmin && (
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftGlobal}
                  onChange={(e) => setDraftGlobal(e.target.checked)}
                />
                Общий ответ (виден всем операторам)
              </label>
            )}
            <Button type="submit" disabled={creating} className="ml-auto gap-1.5">
              <Plus className="h-4 w-4" />
              Добавить
            </Button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Список ответов</h2>
        {replies === null ? (
          <p className="text-sm text-muted-foreground">Загрузка…</p>
        ) : replies.length === 0 ? (
          <p className="text-sm text-muted-foreground">Пока ничего нет</p>
        ) : (
          <ul className="space-y-3">
            {replies.map((r) => (
              <ReplyEditor
                key={r.id}
                reply={r}
                canEdit={canEdit(r)}
                onSave={(p) => onSave(r, p)}
                onDelete={() => onDelete(r)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReplyEditor({
  reply,
  canEdit,
  onSave,
  onDelete,
}: {
  reply: QuickReply;
  canEdit: boolean;
  onSave: (patch: Partial<QuickReply>) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(reply.title);
  const [body, setBody] = useState(reply.body);
  const dirty = title !== reply.title || body !== reply.body;

  useEffect(() => {
    setTitle(reply.title);
    setBody(reply.body);
  }, [reply.id, reply.title, reply.body]);

  return (
    <li className="rounded-2xl bg-card border border-border p-4 space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        {reply.is_global ? (
          <Badge variant="outline" className="gap-1">
            <Globe className="h-3 w-3" /> общий
          </Badge>
        ) : (
          <Badge variant="secondary" className="gap-1">
            <UserIcon className="h-3 w-3" /> личный
          </Badge>
        )}
        {!canEdit && (
          <span className="text-[11px] text-muted-foreground">только просмотр</span>
        )}
      </div>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={!canEdit}
        maxLength={80}
        className="font-medium"
      />
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={!canEdit}
        rows={3}
        maxLength={4000}
      />
      {canEdit && (
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="gap-1.5 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Удалить
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onSave({ title: title.trim(), body: body.trim() })}
            disabled={!dirty || !title.trim() || !body.trim()}
            className="gap-1.5"
          >
            <Save className="h-4 w-4" />
            Сохранить
          </Button>
        </div>
      )}
    </li>
  );
}
