import { useEffect, useState } from "react";
import {
  createFileRoute,
  Outlet,
  Link,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, BarChart3, LogOut, Loader2, Sun, Moon, Settings as SettingsIcon } from "lucide-react";
import wharpLogo from "@/assets/wharp-logo.svg";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  head: () => ({
    meta: [
      { title: "Поддержка — панель оператора" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type Guard = "checking" | "ok" | "no-auth" | "no-role";

function AdminLayout() {
  const navigate = useNavigate();
  const { location } = useRouterState();
  const [guard, setGuard] = useState<Guard>("checking");
  const [email, setEmail] = useState<string>("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "light";
    return (localStorage.getItem("admin-theme") as "dark" | "light") ?? "light";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    localStorage.setItem("admin-theme", theme);
    return () => {
      root.classList.remove("light");
    };
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const { data: u } = await supabase.auth.getUser();
      if (cancelled) return;
      if (!u.user) {
        setGuard("no-auth");
        navigate({ to: "/login", replace: true });
        return;
      }
      setEmail(u.user.email ?? "");
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", u.user.id);
      if (cancelled) return;
      const list = roles ?? [];
      const ok = list.some((r) => r.role === "operator" || r.role === "admin");
      setIsAdmin(list.some((r) => r.role === "admin"));
      setGuard(ok ? "ok" : "no-role");
    };
    check();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/login", replace: true });
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  if (guard === "checking" || guard === "no-auth") {
    return (
      <div className="min-h-[100dvh] grid place-items-center bg-background text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (guard === "no-role") {
    return (
      <div className="min-h-[100dvh] grid place-items-center bg-background px-4">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-semibold">Нет доступа</h1>
          <p className="text-muted-foreground">
            Аккаунт <span className="font-mono">{email}</span> не имеет роли оператора.
            Попросите администратора добавить роль <code>operator</code> для вашего пользователя.
          </p>
          <Button variant="outline" onClick={signOut}>Выйти</Button>
        </div>
      </div>
    );
  }

  const isActive = (to: string) =>
    to === "/admin"
      ? location.pathname === "/admin"
      : location.pathname.startsWith(to);

  return (
    <div className="min-h-[100dvh] bg-muted/30">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-4 sm:px-6 h-16">
          <div className="flex items-center gap-6">
            <Link to="/admin" className="flex items-center gap-3 font-semibold">
              <img src={wharpLogo} alt="wharp" className="h-7 w-auto [.light_&]:invert" />
              <span className="h-8 w-px bg-border" aria-hidden />
              <span className="text-[13px] leading-tight text-muted-foreground font-normal">
                тех. поддержка
                <br />
                пользователей
              </span>
            </Link>
            <nav className="flex items-center gap-1">
              <Link
                to="/admin"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[15px] transition-colors",
                  isActive("/admin") && !isActive("/admin/stats")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                <LayoutDashboard className="h-4 w-4" />
                Тикеты
              </Link>
              {isAdmin && (
                <Link
                  to="/admin/stats"
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[15px] transition-colors",
                    isActive("/admin/stats")
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  <BarChart3 className="h-4 w-4" />
                  Статистика
                </Link>
              )}
              <Link
                to="/admin/settings"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[15px] transition-colors",
                  isActive("/admin/settings")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                <SettingsIcon className="h-4 w-4" />
                Настройки
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Сменить тему"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[15px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Выйти
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
