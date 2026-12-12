import { useEffect, useState } from "react";
import { createFileRoute, Outlet, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { MessagesSquare, Bot, UserCog, Loader2, Megaphone, Database, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/settings")({
  component: SettingsLayout,
});

function SettingsLayout() {
  const { location } = useRouterState();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return setIsAdmin(false);
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      setIsAdmin((roles ?? []).some((r) => r.role === "admin"));
    })();
  }, []);

  useEffect(() => {
    if (location.pathname === "/admin/settings") {
      navigate({ to: "/admin/settings/quick-replies", replace: true });
    }
  }, [location.pathname, navigate]);

  if (isAdmin === null) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const tabs = [
    { to: "/admin/settings/quick-replies", label: "Быстрые ответы", icon: MessagesSquare, adminOnly: false },
    { to: "/admin/settings/welcome", label: "Приветствие", icon: Megaphone, adminOnly: true },
    { to: "/admin/settings/bots", label: "Боты", icon: Bot, adminOnly: true },
    { to: "/admin/settings/ai", label: "ИИ-помощник", icon: Sparkles, adminOnly: true },
    { to: "/admin/settings/databases", label: "Базы данных", icon: Database, adminOnly: true },
    { to: "/admin/settings/users", label: "Сотрудники", icon: UserCog, adminOnly: true },
  ].filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Настройки</h1>
      </div>
      <div className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = location.pathname.startsWith(t.to);
          return (
            <Link
              key={t.to}
              to={t.to}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors",
                active
                  ? "bg-background text-foreground shadow-sm font-medium"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </Link>
          );
        })}
      </div>
      <Outlet />
    </div>
  );
}
