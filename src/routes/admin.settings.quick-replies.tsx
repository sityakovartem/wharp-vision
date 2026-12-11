import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Save,
  Globe,
  User as UserIcon,
  Paperclip,
  FileText,
  X,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { useCurrentService } from "@/hooks/useCurrentService";
import { SERVICE_LABELS, type ServiceKey } from "@/lib/services";


export const Route = createFileRoute("/admin/settings/quick-replies")({
  component: SettingsPage,
});

type Attachment = { url: string; path?: string; name: string; type: string; size: number };

type QuickReply = {
  id: string;
  title: string;
  body: string;
  is_global: boolean;
  created_by: string | null;
  sort_order: number;
  created_at: string;
  service: ServiceKey;
  attachments: Attachment[] | null;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

async function uploadFiles(files: File[]): Promise<Attachment[]> {
  const out: Attachment[] = [];
  for (const f of files) {
    const ext = f.name.split(".").pop() || "bin";
    const path = `quick-replies/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from("support-attachments")
      .upload(path, f, { contentType: f.type, upsert: false });
    if (error) {
      console.error(error);
      toast.error(`Не удалось загрузить ${f.name}`);
      throw error;
    }
    const { data } = supabase.storage
      .from("support-attachments")
      .getPublicUrl(path);
    out.push({
      url: data.publicUrl,
      path,
      name: f.name,
      type: f.type || "application/octet-stream",
      size: f.size,
    });
  }
  return out;
}

function FileChips({
  files,
  onRemove,
}: {
  files: { name: string; type: string; url?: string; file?: File }[];
  onRemove: (i: number) => void;
}) {
  if (files.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {files.map((f, i) => {
        const isImg = f.type.startsWith("image/");
        const url = f.url ?? (f.file && isImg ? URL.createObjectURL(f.file) : null);
        return (
          <div
            key={i}
            className="group relative flex items-center gap-2 rounded-xl border border-border bg-muted/50 py-1.5 pl-2 pr-7 text-xs"
          >
            {isImg && url ? (
              <img src={url} alt={f.name} className="h-8 w-8 rounded-md object-cover" />
            ) : (
              <FileText className="h-4 w-4 text-muted-foreground" />
            )}
            <span className="max-w-[140px] truncate">{f.name}</span>
            <button
              type="button"
              onClick={() => onRemove(i)}
              className="absolute right-1 top-1 rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
              aria-label="Убрать"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function SettingsPage() {
  const svc = useCurrentService();
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [replies, setReplies] = useState<QuickReply[] | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftGlobal, setDraftGlobal] = useState(false);
  const [draftFiles, setDraftFiles] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);
  const draftFileRef = useRef<HTMLInputElement | null>(null);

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
    setReplies((data ?? []) as unknown as QuickReply[]);
  }, [svc.ready, svc.service]);

  useEffect(() => {
    load();
  }, [load]);

  const addDraftFiles = (files: FileList | null) => {
    if (!files) return;
    const next = [...draftFiles];
    for (const f of Array.from(files)) {
      if (next.length >= MAX_FILES) {
        toast.error(`Максимум ${MAX_FILES} файлов`);
        break;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error(`${f.name}: больше 10 МБ`);
        continue;
      }
      next.push(f);
    }
    setDraftFiles(next);
    if (draftFileRef.current) draftFileRef.current.value = "";
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title || (!body && draftFiles.length === 0)) {
      toast.error("Заполните название и текст или прикрепите файл");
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
    try {
      const attachments = await uploadFiles(draftFiles);
      const wantGlobal = draftGlobal && isAdmin;
      const { error } = await supabase.from("quick_replies").insert({
        title,
        body,
        is_global: wantGlobal,
        created_by: wantGlobal ? null : userId,
        sort_order: (replies?.length ?? 0) * 10 + 100,
        service: svc.service,
        attachments,
      });
      if (error) {
        toast.error("Не удалось создать");
        return;
      }
      setDraftTitle("");
      setDraftBody("");
      setDraftGlobal(false);
      setDraftFiles([]);
      toast.success("Быстрый ответ добавлен");
      load();
    } finally {
      setCreating(false);
    }
  };

  const onSave = async (
    r: QuickReply,
    patch: { title: string; body: string; attachments: Attachment[] },
  ) => {
    const { error } = await supabase
      .from("quick_replies")
      .update({
        title: patch.title,
        body: patch.body,
        attachments: patch.attachments,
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

  const canReorder = (r: QuickReply) =>
    isAdmin || (!r.is_global && r.created_by === userId);

  const onMove = async (r: QuickReply, dir: -1 | 1) => {
    if (!replies) return;
    // Порядок меняем внутри своей группы (общие / личные)
    const group = replies.filter((x) => x.is_global === r.is_global);
    const idx = group.findIndex((x) => x.id === r.id);
    const target = group[idx + dir];
    if (!target || !canReorder(r) || !canReorder(target)) return;

    const next = [...group];
    next[idx] = target;
    next[idx + dir] = r;

    // Оптимистично обновим локально
    setReplies((prev) =>
      prev
        ? prev.map((x) => {
            const pos = next.findIndex((n) => n.id === x.id);
            return pos === -1 ? x : { ...x, sort_order: pos * 10 + 100 };
          })
        : prev,
    );

    const results = await Promise.all(
      next.map((x, i) =>
        supabase
          .from("quick_replies")
          .update({ sort_order: i * 10 + 100 })
          .eq("id", x.id),
      ),
    );
    if (results.some((res) => res.error)) toast.error("Не удалось изменить порядок");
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
        <h1 className="text-2xl font-semibold tracking-tight">Быстрые ответы</h1>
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
            onPaste={(e) => {
              const f = e.clipboardData?.files;
              if (f && f.length > 0) {
                e.preventDefault();
                addDraftFiles(f);
              }
            }}
            placeholder="Текст сообщения, которое будет отправлено клиенту"
            rows={4}
            maxLength={4000}
          />
          <FileChips
            files={draftFiles.map((f) => ({ name: f.name, type: f.type, file: f }))}
            onRemove={(i) => setDraftFiles((p) => p.filter((_, idx) => idx !== i))}
          />
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <input
                ref={draftFileRef}
                type="file"
                multiple
                accept="image/*,application/pdf,.doc,.docx,.txt,.zip,.log"
                className="hidden"
                onChange={(e) => addDraftFiles(e.target.files)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => draftFileRef.current?.click()}
                className="gap-1.5"
              >
                <Paperclip className="h-4 w-4" />
                Прикрепить
              </Button>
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
            </div>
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
            {replies.map((r) => {
              const group = replies.filter((x) => x.is_global === r.is_global);
              const idx = group.findIndex((x) => x.id === r.id);
              return (
                <ReplyEditor
                  key={r.id}
                  reply={r}
                  canEdit={canEdit(r)}
                  canMoveUp={canReorder(r) && idx > 0 && canReorder(group[idx - 1])}
                  canMoveDown={
                    canReorder(r) &&
                    idx < group.length - 1 &&
                    canReorder(group[idx + 1])
                  }
                  onMoveUp={() => onMove(r, -1)}
                  onMoveDown={() => onMove(r, 1)}
                  onSave={(p) => onSave(r, p)}
                  onDelete={() => onDelete(r)}
                />
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReplyEditor({
  reply,
  canEdit,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onSave,
  onDelete,
}: {
  reply: QuickReply;
  canEdit: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSave: (patch: { title: string; body: string; attachments: Attachment[] }) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(reply.title);
  const [body, setBody] = useState(reply.body);
  const [existing, setExisting] = useState<Attachment[]>(
    Array.isArray(reply.attachments) ? reply.attachments : [],
  );
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTitle(reply.title);
    setBody(reply.body);
    setExisting(Array.isArray(reply.attachments) ? reply.attachments : []);
    setNewFiles([]);
  }, [reply.id, reply.title, reply.body, reply.attachments]);

  const dirty =
    title !== reply.title ||
    body !== reply.body ||
    newFiles.length > 0 ||
    JSON.stringify(existing) !== JSON.stringify(reply.attachments ?? []);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const next = [...newFiles];
    for (const f of Array.from(files)) {
      if (existing.length + next.length >= MAX_FILES) {
        toast.error(`Максимум ${MAX_FILES} файлов`);
        break;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error(`${f.name}: больше 10 МБ`);
        continue;
      }
      next.push(f);
    }
    setNewFiles(next);
    if (fileRef.current) fileRef.current.value = "";
  };

  const save = async () => {
    setSaving(true);
    try {
      const uploaded = await uploadFiles(newFiles);
      onSave({
        title: title.trim(),
        body: body.trim(),
        attachments: [...existing, ...uploaded],
      });
    } finally {
      setSaving(false);
    }
  };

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
        {existing.length + newFiles.length > 0 && (
          <Badge variant="outline" className="gap-1">
            <Paperclip className="h-3 w-3" /> {existing.length + newFiles.length}
          </Badge>
        )}
        {!canEdit && (
          <span className="text-[11px] text-muted-foreground">только просмотр</span>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={!canMoveUp}
            onClick={onMoveUp}
            aria-label="Выше"
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={!canMoveDown}
            onClick={onMoveDown}
            aria-label="Ниже"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        </div>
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
        onPaste={(e) => {
          if (!canEdit) return;
          const f = e.clipboardData?.files;
          if (f && f.length > 0) {
            e.preventDefault();
            addFiles(f);
          }
        }}
        disabled={!canEdit}
        rows={3}
        maxLength={4000}
      />
      <FileChips
        files={[
          ...existing.map((a) => ({ name: a.name, type: a.type, url: a.url })),
          ...newFiles.map((f) => ({ name: f.name, type: f.type, file: f })),
        ]}
        onRemove={(i) => {
          if (i < existing.length) {
            setExisting((p) => p.filter((_, idx) => idx !== i));
          } else {
            const j = i - existing.length;
            setNewFiles((p) => p.filter((_, idx) => idx !== j));
          }
        }}
      />
      {canEdit && (
        <div className="flex items-center justify-end gap-2 flex-wrap">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.doc,.docx,.txt,.zip,.log"
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            className="gap-1.5 mr-auto"
          >
            <Paperclip className="h-4 w-4" />
            Прикрепить
          </Button>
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
            onClick={save}
            disabled={!dirty || saving || !title.trim() || (!body.trim() && existing.length + newFiles.length === 0)}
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
