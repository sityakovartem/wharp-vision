import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AppRole = "admin" | "operator" | "user";
export type ServiceKey = "wharp" | "horda" | "hit";

const SERVICES: ServiceKey[] = ["wharp", "horda", "hit"];
const isService = (v: unknown): v is ServiceKey =>
  v === "wharp" || v === "horda" || v === "hit";

export type AdminUserRow = {
  id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin: boolean;
  operator_services: ServiceKey[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function ensureAdmin(context: any): Promise<void> {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!data) throw new Error("Forbidden");
}

export const listUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminUserRow[]> => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adm: any = supabaseAdmin;

    const { data: usersResp, error: uErr } = await adm.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    if (uErr) throw new Error(uErr.message);

    const { data: roles, error: rErr } = await adm
      .from("user_roles")
      .select("user_id, role, service");
    if (rErr) throw new Error(rErr.message);

    const byUser = new Map<string, { is_admin: boolean; services: Set<ServiceKey> }>();
    for (const r of roles ?? []) {
      const entry = byUser.get(r.user_id) ?? { is_admin: false, services: new Set() };
      if (r.role === "admin") entry.is_admin = true;
      if (r.role === "operator" && isService(r.service)) entry.services.add(r.service);
      byUser.set(r.user_id, entry);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const users = (usersResp?.users ?? []) as any[];
    const out: AdminUserRow[] = users
      .map((u) => {
        const e = byUser.get(u.id);
        return {
          id: u.id as string,
          email: (u.email ?? null) as string | null,
          created_at: u.created_at as string,
          last_sign_in_at: (u.last_sign_in_at ?? null) as string | null,
          is_admin: !!e?.is_admin,
          operator_services: e ? Array.from(e.services).sort() as ServiceKey[] : [],
        };
      })
      // show only staff (admins or operators)
      .filter((u) => u.is_admin || u.operator_services.length > 0)
      .sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""));
    return out;
  });

function parseRolesInput(d: {
  is_admin?: boolean;
  services?: string[];
}): { is_admin: boolean; services: ServiceKey[] } {
  const is_admin = !!d.is_admin;
  const svcRaw = Array.isArray(d.services) ? d.services : [];
  const services = Array.from(new Set(svcRaw.filter(isService))) as ServiceKey[];
  return { is_admin, services };
}

export const createStaffUser = createServerFn({ method: "POST" })
  .inputValidator((d: {
    email: string;
    password: string;
    is_admin?: boolean;
    services?: string[];
  }) => {
    const email = (d?.email ?? "").trim().toLowerCase();
    const password = d?.password ?? "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Некорректный email");
    if (password.length < 8) throw new Error("Пароль минимум 8 символов");
    if (password.length > 200) throw new Error("Пароль слишком длинный");
    const { is_admin, services } = parseRolesInput(d);
    if (!is_admin && services.length === 0)
      throw new Error("Назначьте админа или хотя бы один сервис");
    return { email, password, is_admin, services };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adm: any = supabaseAdmin;

    const { data: created, error } = await adm.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    if (error) throw new Error(error.message);
    const uid = created.user.id as string;

    const rows: { user_id: string; role: AppRole; service: string | null }[] = [];
    if (data.is_admin) rows.push({ user_id: uid, role: "admin", service: null });
    for (const s of data.services) rows.push({ user_id: uid, role: "operator", service: s });
    if (rows.length) {
      const { error: rErr } = await adm.from("user_roles").insert(rows);
      if (rErr) throw new Error(rErr.message);
    }
    return { id: uid };
  });

export const updateStaffRoles = createServerFn({ method: "POST" })
  .inputValidator((d: {
    user_id: string;
    is_admin?: boolean;
    services?: string[];
  }) => {
    const user_id = String(d?.user_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(user_id)) throw new Error("Bad user_id");
    const { is_admin, services } = parseRolesInput(d);
    return { user_id, is_admin, services };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await ensureAdmin(context);
    if (data.user_id === context.userId && !data.is_admin) {
      throw new Error("Нельзя снять с себя роль администратора");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adm: any = supabaseAdmin;

    // Reset staff roles for this user, then re-insert
    const { error: dErr } = await adm
      .from("user_roles")
      .delete()
      .eq("user_id", data.user_id)
      .in("role", ["admin", "operator"]);
    if (dErr) throw new Error(dErr.message);

    const rows: { user_id: string; role: AppRole; service: string | null }[] = [];
    if (data.is_admin) rows.push({ user_id: data.user_id, role: "admin", service: null });
    for (const s of data.services) rows.push({ user_id: data.user_id, role: "operator", service: s });
    if (rows.length) {
      const { error: iErr } = await adm.from("user_roles").insert(rows);
      if (iErr) throw new Error(iErr.message);
    }
    return { ok: true };
  });

export const resetStaffPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { user_id: string; password: string }) => {
    const user_id = String(d?.user_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(user_id)) throw new Error("Bad user_id");
    const password = d?.password ?? "";
    if (password.length < 8) throw new Error("Пароль минимум 8 символов");
    if (password.length > 200) throw new Error("Пароль слишком длинный");
    return { user_id, password };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adm: any = supabaseAdmin;
    const { error } = await adm.auth.admin.updateUserById(data.user_id, {
      password: data.password,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteStaffUser = createServerFn({ method: "POST" })
  .inputValidator((d: { user_id: string }) => {
    const user_id = String(d?.user_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(user_id)) throw new Error("Bad user_id");
    return { user_id };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await ensureAdmin(context);
    if (data.user_id === context.userId) {
      throw new Error("Нельзя удалить свою учётку");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adm: any = supabaseAdmin;
    const { error } = await adm.auth.admin.deleteUser(data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listServicesConst = SERVICES;
