import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Role = "admin" | "operator";
type Service = "wharp" | "horda" | "hit" | "polus";

export type UserRow = {
  id: string;
  email: string;
  display_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin: boolean;
  is_senior: boolean;
  operator_services: Service[];
  password: string | null;
};

async function ensureAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error || !data) throw new Error("Forbidden");
}

export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: usersData, error: uErr } =
      await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (uErr) throw uErr;

    const { data: rolesData, error: rErr } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, role, service");
    if (rErr) throw rErr;

    const { data: credsData } = await supabaseAdmin
      .from("user_credentials")
      .select("user_id, password");
    const passwordByUser = new Map<string, string>(
      (credsData ?? []).map((c: any) => [c.user_id, c.password]),
    );

    const { data: flagsData } = await supabaseAdmin
      .from("user_flags")
      .select("user_id, is_senior");
    const seniorByUser = new Map<string, boolean>(
      (flagsData ?? []).map((f: any) => [f.user_id, !!f.is_senior]),
    );

    const rolesByUser = new Map<
      string,
      { is_admin: boolean; operator_services: Service[] }
    >();
    for (const r of rolesData ?? []) {
      const entry = rolesByUser.get(r.user_id) ?? {
        is_admin: false,
        operator_services: [] as Service[],
      };
      if (r.role === "admin") entry.is_admin = true;
      if (r.role === "operator" && r.service)
        entry.operator_services.push(r.service as Service);
      rolesByUser.set(r.user_id, entry);
    }

    const users: UserRow[] = (usersData.users ?? []).map((u) => {
      const e = rolesByUser.get(u.id) ?? { is_admin: false, operator_services: [] };
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      const displayName =
        (typeof meta.display_name === "string" && meta.display_name) ||
        (typeof meta.name === "string" && (meta.name as string)) ||
        null;
      return {
        id: u.id,
        email: u.email ?? "",
        display_name: displayName,
        created_at: u.created_at ?? "",
        last_sign_in_at: u.last_sign_in_at ?? null,
        is_admin: e.is_admin,
        is_senior: seniorByUser.get(u.id) ?? false,
        operator_services: e.operator_services.sort(),
        password: passwordByUser.get(u.id) ?? null,
      };
    });
    users.sort((a, b) => a.email.localeCompare(b.email));
    return users;
  });

export const createUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      email: string;
      password: string;
      name?: string;
      is_admin: boolean;
      operator_services: Service[];
    }) => d,
  )
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    const email = data.email.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new Error("Некорректный email");
    if (!data.password || data.password.length < 8)
      throw new Error("Пароль минимум 8 символов");

    const displayName = (data.name ?? "").trim();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: displayName ? { display_name: displayName } : {},
    });
    if (error) throw new Error(error.message);
    const userId = created.user!.id;

    await supabaseAdmin
      .from("user_credentials")
      .upsert({ user_id: userId, password: data.password, updated_at: new Date().toISOString() });

    const rows: { user_id: string; role: Role; service: Service | null }[] = [];
    if (data.is_admin) {
      rows.push({ user_id: userId, role: "admin", service: null });
    } else {
      const services = Array.from(new Set(data.operator_services)).filter(
        (s): s is Service => s === "wharp" || s === "horda" || s === "hit" || s === "polus",
      );
      for (const s of services)
        rows.push({ user_id: userId, role: "operator", service: s });
    }

    if (rows.length > 0) {
      const { error: rErr } = await supabaseAdmin.from("user_roles").insert(rows);
      if (rErr) throw new Error(rErr.message);
    }
    return { ok: true, id: userId };
  });

export const setUserRoles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      user_id: string;
      is_admin: boolean;
      operator_services: Service[];
    }) => d,
  )
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // safety: don't let the last admin remove their own admin role
    if (!data.is_admin && data.user_id === context.userId) {
      const { count } = await supabaseAdmin
        .from("user_roles")
        .select("*", { count: "exact", head: true })
        .eq("role", "admin");
      if ((count ?? 0) <= 1)
        throw new Error("Нельзя снять последнего администратора");
    }

    const { error: delErr } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", data.user_id);
    if (delErr) throw new Error(delErr.message);

    const rows: { user_id: string; role: Role; service: Service | null }[] = [];
    if (data.is_admin) {
      rows.push({ user_id: data.user_id, role: "admin", service: null });
    } else {
      const services = Array.from(new Set(data.operator_services)).filter(
        (s): s is Service => s === "wharp" || s === "horda" || s === "hit" || s === "polus",
      );
      for (const s of services)
        rows.push({ user_id: data.user_id, role: "operator", service: s });
    }

    if (rows.length > 0) {
      const { error: iErr } = await supabaseAdmin.from("user_roles").insert(rows);
      if (iErr) throw new Error(iErr.message);
    }
    return { ok: true };
  });

export const resetUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; password: string }) => d)
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    if (!data.password || data.password.length < 8)
      throw new Error("Пароль минимум 8 символов");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, {
      password: data.password,
    });
    if (error) throw new Error(error.message);
    await supabaseAdmin
      .from("user_credentials")
      .upsert({ user_id: data.user_id, password: data.password, updated_at: new Date().toISOString() });
    return { ok: true };
  });

export const deleteUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string }) => d)
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    if (data.user_id === context.userId)
      throw new Error("Нельзя удалить самого себя");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setUserName = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; name: string }) => d)
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: got, error: gErr } = await supabaseAdmin.auth.admin.getUserById(data.user_id);
    if (gErr) throw new Error(gErr.message);
    const prevMeta = (got.user?.user_metadata ?? {}) as Record<string, unknown>;
    const name = data.name.trim();
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, {
      user_metadata: { ...prevMeta, display_name: name || null },
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setUserSenior = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; is_senior: boolean }) => d)
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_flags")
      .upsert(
        { user_id: data.user_id, is_senior: data.is_senior, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type StaffBasic = { id: string; email: string; display_name: string | null };

export const listStaffBasic = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StaffBasic[]> => {
    void context.userId;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    if (error) throw new Error(error.message);
    return (data.users ?? []).map((u) => {
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      const display_name =
        (typeof meta.display_name === "string" && (meta.display_name as string)) ||
        (typeof meta.name === "string" && (meta.name as string)) ||
        null;
      return { id: u.id, email: u.email ?? "", display_name };
    });
  });

export const reassignTicketOperator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { ticket_id: string; new_operator: string | null }) => d)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("reassign_ticket", {
      _ticket_id: data.ticket_id,
      _new_operator: data.new_operator as unknown as string,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
