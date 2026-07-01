import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { UserPlus, Trash2, Shield, KeyRound, Users, Save, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import {
  listUsers,
  createStaffUser,
  updateStaffRoles,
  resetStaffPassword,
  deleteStaffUser,
  type AdminUserRow,
  type ServiceKey,
} from "@/lib/user-admin.functions";
import { SERVICES, SERVICE_LABELS } from "@/lib/services";
import { cn } from "@/lib/utils";

function ServicePills({
  value,
  onChange,
  disabled,
}: {
  value: ServiceKey[];
  onChange: (v: ServiceKey[]) => void;
  disabled?: boolean;
}) {
  const toggle = (s: ServiceKey) => {
    if (disabled) return;
    onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s]);
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {SERVICES.map((s) => {
        const active = value.includes(s);
        return (
          <button
            key={s}
            type="button"
            onClick={() => toggle(s)}
            disabled={disabled}
            className={cn(
              "px-2.5 py-1 text-xs rounded-md border transition-colors",
              active
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background border-border text-muted-foreground hover:text-foreground",
              disabled && "opacity-50 cursor-not-allowed",
            )}
          >
            {SERVICE_LABELS[s]}
          </button>
        );
      })}
    </div>
  );
}

export function StaffManagementBlock({ currentUserId }: { currentUserId: string | null }) {
  const list = useServerFn(listUsers);
  const create = useServerFn(createStaffUser);
  const update = useServerFn(updateStaffRoles);
  const resetPwd = useServerFn(resetStaffPassword);
  const del = useServerFn(deleteStaffUser);

  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await list();
      setRows(r);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Не удалось загрузить");
    } finally {
      setLoading(false);
    }
  }, [list]);

  useEffect(() => {
    load();
  }, [load]);

  // Create form
  const [nEmail, setNEmail] = useState("");
  const [nPassword, setNPassword] = useState("");
  const [nIsAdmin, setNIsAdmin] = useState(false);
  const [nServices, setNServices] = useState<ServiceKey[]>([]);
  const [creating, setCreating] = useState(false);

  const submitCreate = async () => {
    if (!nEmail.trim() || nPassword.length < 8) {
      toast.error("Email и пароль (мин. 8 символов) обязательны");
      return;
    }
    if (!nIsAdmin && nServices.length === 0) {
      toast.error("Отметьте админа или выберите сервисы");
      return;
    }
    setCreating(true);
    try {
      await create({
        data: {
          email: nEmail.trim(),
          password: nPassword,
          is_admin: nIsAdmin,
          services: nServices,
        },
      });
      toast.success("Учётка создана");
      setNEmail("");
      setNPassword("");
      setNIsAdmin(false);
      setNServices([]);
      setShowCreate(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Не удалось создать");
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card border border-border p-3 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Users className="h-4 w-4" />
          Сотрудники
          {rows && (
            <span className="text-xs font-normal text-muted-foreground">
              · {rows.length}
            </span>
          )}
        </h2>
        <Button
          size="sm"
          variant={showCreate ? "outline" : "default"}
          onClick={() => setShowCreate((v) => !v)}
          className="gap-1.5"
        >
          {showCreate ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {showCreate ? "Отмена" : "Добавить"}
        </Button>
      </div>

      {showCreate && (
        <div className="rounded-xl border border-border bg-background p-3 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="email"
              placeholder="email@example.com"
              value={nEmail}
              onChange={(e) => setNEmail(e.target.value)}
              autoComplete="off"
            />
            <Input
              type="text"
              placeholder="Пароль (мин. 8)"
              value={nPassword}
              onChange={(e) => setNPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={nIsAdmin}
                onChange={(e) => setNIsAdmin(e.target.checked)}
              />
              <Shield className="h-3.5 w-3.5" /> Администратор
            </label>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs text-muted-foreground shrink-0">Сервисы:</span>
              <ServicePills value={nServices} onChange={setNServices} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button size="sm" onClick={submitCreate} disabled={creating}>
              {creating ? "…" : "Создать"}
            </Button>
          </div>
        </div>
      )}

      {loading && !rows ? (
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      ) : rows && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Пока нет сотрудников</p>
      ) : (
        <ul className="space-y-2">
          {rows?.map((u) => (
            <StaffRow
              key={u.id}
              row={u}
              isMe={u.id === currentUserId}
              editing={editingId === u.id}
              onStartEdit={() => setEditingId(u.id)}
              onCancelEdit={() => setEditingId(null)}
              onSave={async (patch) => {
                try {
                  await update({ data: { user_id: u.id, ...patch } });
                  toast.success("Обновлено");
                  setEditingId(null);
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
              onResetPwd={async (pwd) => {
                try {
                  await resetPwd({ data: { user_id: u.id, password: pwd } });
                  toast.success("Пароль обновлён");
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
              onDelete={async () => {
                if (!confirm(`Удалить учётку ${u.email}?`)) return;
                try {
                  await del({ data: { user_id: u.id } });
                  toast.success("Удалено");
                  load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Ошибка");
                }
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function StaffRow({
  row,
  isMe,
  editing,
  onStartEdit,
  onCancelEdit,
  onSave,
  onResetPwd,
  onDelete,
}: {
  row: AdminUserRow;
  isMe: boolean;
  editing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSave: (p: { is_admin: boolean; services: ServiceKey[] }) => Promise<void>;
  onResetPwd: (pwd: string) => Promise<void>;
  onDelete: () => void;
}) {
  const [isAdmin, setIsAdmin] = useState(row.is_admin);
  const [services, setServices] = useState<ServiceKey[]>(row.operator_services);
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  useEffect(() => {
    setIsAdmin(row.is_admin);
    setServices(row.operator_services);
  }, [row.is_admin, row.operator_services, editing]);

  return (
    <li className="rounded-xl border border-border bg-background p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate">
            {row.email ?? row.id.slice(0, 8)}
            {isMe && (
              <span className="ml-2 text-[11px] font-normal text-muted-foreground">
                (вы)
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {row.is_admin && (
              <Badge variant="default" className="gap-1 text-[11px]">
                <Shield className="h-3 w-3" /> админ
              </Badge>
            )}
            {row.operator_services.map((s) => (
              <Badge key={s} variant="secondary" className="text-[11px]">
                {SERVICE_LABELS[s]}
              </Badge>
            ))}
            {!row.is_admin && row.operator_services.length === 0 && (
              <span className="text-[11px] text-muted-foreground">без ролей</span>
            )}
          </div>
        </div>
        {!editing && (
          <div className="flex items-center gap-1 shrink-0">
            <Button size="sm" variant="outline" onClick={onStartEdit}>
              Изменить
            </Button>
          </div>
        )}
      </div>

      {editing && (
        <div className="space-y-3 pt-2 border-t border-border">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
              />
              <Shield className="h-3.5 w-3.5" /> Администратор
            </label>
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="text-xs text-muted-foreground shrink-0">Сервисы:</span>
              <ServicePills value={services} onChange={setServices} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowPwd((v) => !v)}
              className="gap-1.5"
            >
              <KeyRound className="h-4 w-4" />
              {showPwd ? "Скрыть пароль" : "Сменить пароль"}
            </Button>
            {!isMe && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onDelete}
                className="gap-1.5 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" /> Удалить
              </Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="outline" onClick={onCancelEdit}>
                Отмена
              </Button>
              <Button
                size="sm"
                onClick={() => onSave({ is_admin: isAdmin, services })}
                className="gap-1.5"
              >
                <Save className="h-4 w-4" /> Сохранить
              </Button>
            </div>
          </div>

          {showPwd && (
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Новый пароль (мин. 8)"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                autoComplete="new-password"
              />
              <Button
                size="sm"
                onClick={async () => {
                  if (pwd.length < 8) {
                    toast.error("Мин. 8 символов");
                    return;
                  }
                  await onResetPwd(pwd);
                  setPwd("");
                  setShowPwd(false);
                }}
              >
                Сохранить
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
