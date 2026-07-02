import { useEffect, useState } from "react";
import {
  createFileRoute,
  Outlet,
  Link,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { heartbeat } from "@/lib/activity.functions";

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
  Archive,
  Users,
  Megaphone,
  Menu,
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
  const [menuOpen, setMenuOpen] = useState(false);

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

  const ping = useServerFn(heartbeat);
  useEffect(() => {
    if (guard !== "ok") return;
    let stopped = false;
    const tick = () => {
      if (stopped || document.visibilityState !== "visible") return;
      ping().catch(() => {});
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    const onVis = () => tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [guard, ping]);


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

  const navItems = [
    { to: "/admin", label: "Тикеты", icon: LayoutDashboard, adminOnly: false },
    { to: "/admin/stats", label: "Статистика", icon: BarChart3, adminOnly: true },
    { to: "/admin/archive", label: "Архив", icon: Archive, adminOnly: false },
    { to: "/admin/subscribers", label: "База", icon: Users, adminOnly: true },
    { to: "/admin/broadcast", label: "Рассылка", icon: Megaphone, adminOnly: true },
    { to: "/admin/settings", label: "Настройки", icon: SettingsIcon, adminOnly: true },
  ].filter((i) => !i.adminOnly || isAdmin);

  const activeItem = navItems.find((i) =>
    i.to === "/admin"
      ? location.pathname === "/admin"
      : location.pathname.startsWith(i.to),
  );




  return (
    <div className="min-h-[100dvh] bg-muted/30">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-2 px-3 sm:px-6 h-14 sm:h-16">
          <div className="flex items-center gap-2 sm:gap-6 min-w-0 flex-1">
            {/* Mobile: hamburger */}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="sm:hidden shrink-0" aria-label="Меню">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[85vw] max-w-xs p-0 flex flex-col">
                <SheetHeader className="p-4 border-b border-border text-left">
                  <SheetTitle className="flex items-center gap-2">
                    <img src={wharpLogo} alt="wharp" className="h-6 w-auto [.light_&]:invert" />
                    <span className="text-sm font-normal text-muted-foreground">
                      тех. поддержка
                    </span>
                  </SheetTitle>
                </SheetHeader>
                {svc.ready && svc.availableServices.length > 1 && (
                  <div className="p-3 border-b border-border">
                    <div className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1.5">
                      Сервис
                    </div>
                    <div className="flex items-center rounded-md border border-border bg-background p-0.5">
                      {svc.availableServices.map((s) => (
                        <button
                          key={s}
                          onClick={() => svc.setService(s)}
                          className={cn(
                            "flex-1 px-2 py-1.5 text-xs rounded transition-colors",
                            svc.service === s
                              ? "bg-muted text-foreground font-medium"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {SERVICE_LABELS[s]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {svc.ready && svc.availableServices.length === 1 && (
                  <div className="p-3 border-b border-border text-xs text-muted-foreground">
                    Сервис:{" "}
                    <span className="font-medium text-foreground">
                      {SERVICE_LABELS[svc.availableServices[0]]}
                    </span>
                  </div>
                )}

                <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = item === activeItem;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors",
                          active
                            ? "bg-muted text-foreground font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
                <div className="border-t border-border p-2 space-y-0.5">
                  <button
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  >
                    {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    {theme === "dark" ? "Светлая тема" : "Тёмная тема"}
                  </button>
                  <div className="px-3 py-1.5 text-xs text-muted-foreground truncate">{email}</div>
                  <button
                    onClick={signOut}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Выйти
                  </button>
                </div>
              </SheetContent>
            </Sheet>

            <Link to="/admin" className="flex items-center gap-2 sm:gap-3 font-semibold shrink-0 min-w-0">
              <img src={wharpLogo} alt="wharp" className="h-6 sm:h-7 w-auto [.light_&]:invert" />
              <span className="hidden sm:block h-8 w-px bg-border" aria-hidden />
              <span className="hidden sm:block text-[13px] leading-tight text-muted-foreground font-normal">
                тех. поддержка
                <br />
                пользователей
              </span>
              <span className="sm:hidden text-sm truncate">
                {activeItem?.label ?? "Админка"}
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden sm:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item === activeItem;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[15px] transition-colors",
                      active
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {svc.ready && svc.availableServices.length > 1 && (
              <div className="flex items-center rounded-md border border-border bg-background p-0.5 mr-1">
                {svc.availableServices.map((s) => (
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
            {svc.ready && svc.availableServices.length === 1 && (
              <span className="inline-block text-xs font-medium px-2 py-1 rounded-md bg-muted text-foreground mr-1">
                {SERVICE_LABELS[svc.availableServices[0]]}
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
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[15px] text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Выйти"
            >
              <LogOut className="h-4 w-4" />
              <span>Выйти</span>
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

