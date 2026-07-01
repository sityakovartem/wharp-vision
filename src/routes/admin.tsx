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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  LayoutDashboard,
  BarChart3,
  LogOut,
  Loader2,
  Sun,
  Moon,
  Settings as SettingsIcon,
  Bot,
  Archive,
  Users,
  Megaphone,
  Menu,
  UserCog,
} from "lucide-react";
import wharpLogo from "@/assets/wharp-logo.svg";
import { cn } from "@/lib/utils";
import { useCurrentService } from "@/hooks/useCurrentService";
import { SERVICES, SERVICE_LABELS } from "@/lib/services";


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
  const svc = useCurrentService();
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
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-2 px-3 sm:px-6 h-14 sm:h-16">
          <div className="flex items-center gap-3 sm:gap-6 min-w-0">
            <Link to="/admin" className="flex items-center gap-2 sm:gap-3 font-semibold shrink-0">
              <img src={wharpLogo} alt="wharp" className="h-6 sm:h-7 w-auto [.light_&]:invert" />
              <span className="hidden sm:block h-8 w-px bg-border" aria-hidden />
              <span className="hidden sm:block text-[13px] leading-tight text-muted-foreground font-normal">
                тех. поддержка
                <br />
                пользователей
              </span>
            </Link>
            <nav className="flex items-center gap-0.5 sm:gap-1">
              <Link
                to="/admin"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                  isActive("/admin") && !isActive("/admin/stats") && !isActive("/admin/settings")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Тикеты</span>
              </Link>
              {isAdmin && (
                <Link
                  to="/admin/stats"
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                    isActive("/admin/stats")
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  <BarChart3 className="h-4 w-4" />
                  <span className="hidden sm:inline">Статистика</span>
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin/bots"
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                    isActive("/admin/bots")
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  <Bot className="h-4 w-4" />
                  <span className="hidden sm:inline">Боты</span>
                </Link>
              )}
              <Link
                to="/admin/archive"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                  isActive("/admin/archive")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                <Archive className="h-4 w-4" />
                <span className="hidden sm:inline">Архив</span>
              </Link>
              {isAdmin && (
                <Link
                  to="/admin/subscribers"
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                    isActive("/admin/subscribers")
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  <Users className="h-4 w-4" />
                  <span className="hidden sm:inline">База</span>
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin/broadcast"
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                    isActive("/admin/broadcast")
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  )}
                >
                  <Megaphone className="h-4 w-4" />
                  <span className="hidden sm:inline">Рассылка</span>
                </Link>
              )}
              <Link
                to="/admin/settings"
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] transition-colors",
                  isActive("/admin/settings")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                )}
              >
                <SettingsIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Настройки</span>
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {svc.ready && svc.isAdmin && (
              <div className="hidden sm:flex items-center rounded-md border border-border bg-background p-0.5 mr-1">
                {SERVICES.map((s) => (
                  <button
                    key={s}
                    onClick={() => svc.setService(s)}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded transition-colors",
                      svc.service === s
                        ? "bg-muted text-foreground font-medium"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {SERVICE_LABELS[s]}
                  </button>
                ))}
              </div>
            )}
            {svc.ready && svc.isAdmin && (
              <select
                value={svc.service}
                onChange={(e) => svc.setService(e.target.value as typeof svc.service)}
                className="sm:hidden h-8 rounded-md border border-input bg-background px-2 text-xs mr-1"
                aria-label="Сервис"
              >
                {SERVICES.map((s) => (
                  <option key={s} value={s}>{SERVICE_LABELS[s]}</option>
                ))}
              </select>
            )}
            {svc.ready && !svc.isAdmin && svc.operatorService && (
              <span className="hidden sm:inline-block text-xs font-medium px-2 py-1 rounded-md bg-muted text-foreground mr-1">
                {SERVICE_LABELS[svc.operatorService]}
              </span>
            )}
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
              className="flex items-center gap-1.5 rounded-md px-2 sm:px-3 py-1.5 text-sm sm:text-[15px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Выйти"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-3 sm:px-6 py-4 sm:py-6">
        <Outlet />
      </main>
    </div>
  );
}
