import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isServiceKey, parseService, SERVICES, type ServiceKey } from "@/lib/services";

const LS_KEY = "admin-service";
const EVT = "admin-service-change";

type State = {
  ready: boolean;
  isAdmin: boolean;
  /** All services this user can access (admins see all). */
  allowedServices: ServiceKey[];
  /** Active service used for filtering. */
  service: ServiceKey;
};

export function useCurrentService() {
  const [state, setState] = useState<State>({
    ready: false,
    isAdmin: false,
    allowedServices: [],
    service: "wharp",
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (cancelled || !u.user) return;
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role, service")
        .eq("user_id", u.user.id);
      if (cancelled) return;
      const list = roles ?? [];
      const isAdmin = list.some((r) => r.role === "admin");
      const opServices = list
        .filter((r) => r.role === "operator" && isServiceKey(r.service))
        .map((r) => r.service as ServiceKey);
      const allowed: ServiceKey[] = isAdmin
        ? SERVICES
        : Array.from(new Set(opServices));

      let active: ServiceKey;
      const stored =
        typeof window !== "undefined" ? window.localStorage.getItem(LS_KEY) : null;
      const storedKey = parseService(stored, allowed[0] ?? "wharp");
      if (allowed.length === 0) active = "wharp";
      else if (allowed.includes(storedKey)) active = storedKey;
      else active = allowed[0];

      setState({ ready: true, isAdmin, allowedServices: allowed, service: active });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (e: Event) => {
      const next = (e as CustomEvent<ServiceKey>).detail;
      if (!isServiceKey(next)) return;
      setState((prev) =>
        prev.allowedServices.includes(next) ? { ...prev, service: next } : prev,
      );
    };
    window.addEventListener(EVT, handler as EventListener);
    return () => window.removeEventListener(EVT, handler as EventListener);
  }, []);

  const setService = useCallback((s: ServiceKey) => {
    setState((prev) => {
      if (!prev.allowedServices.includes(s)) return prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_KEY, s);
        window.dispatchEvent(new CustomEvent<ServiceKey>(EVT, { detail: s }));
      }
      return { ...prev, service: s };
    });
  }, []);

  // Backward-compat: some code reads operatorService (first non-admin service)
  const operatorService: ServiceKey | null = state.isAdmin
    ? null
    : state.allowedServices[0] ?? null;

  return { ...state, operatorService, setService };
}
