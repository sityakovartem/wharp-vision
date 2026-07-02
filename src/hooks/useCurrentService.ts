import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isServiceKey, parseService, SERVICES, type ServiceKey } from "@/lib/services";

const LS_KEY = "admin-service";
const EVT = "admin-service-change";

type State = {
  ready: boolean;
  isAdmin: boolean;
  /** All services the operator can access (empty for admins — admins get all). */
  operatorServices: ServiceKey[];
  /** Active service used for filtering. */
  service: ServiceKey;
};

export function useCurrentService() {
  const [state, setState] = useState<State>({
    ready: false,
    isAdmin: false,
    operatorServices: [],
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
      const opServices = Array.from(
        new Set(
          list
            .filter((r) => r.role === "operator" && isServiceKey(r.service))
            .map((r) => r.service as ServiceKey),
        ),
      );

      const allowed = isAdmin ? SERVICES : opServices;
      const stored =
        typeof window !== "undefined" ? window.localStorage.getItem(LS_KEY) : null;
      const storedParsed = parseService(stored, allowed[0] ?? "wharp");
      const active = allowed.includes(storedParsed)
        ? storedParsed
        : (allowed[0] ?? "wharp");

      setState({ ready: true, isAdmin, operatorServices: opServices, service: active });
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
      setState((prev) => {
        const allowed = prev.isAdmin ? SERVICES : prev.operatorServices;
        if (!allowed.includes(next)) return prev;
        return { ...prev, service: next };
      });
    };
    window.addEventListener(EVT, handler as EventListener);
    return () => window.removeEventListener(EVT, handler as EventListener);
  }, []);

  const setService = useCallback((s: ServiceKey) => {
    setState((prev) => {
      const allowed = prev.isAdmin ? SERVICES : prev.operatorServices;
      if (!allowed.includes(s)) return prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(LS_KEY, s);
        window.dispatchEvent(new CustomEvent<ServiceKey>(EVT, { detail: s }));
      }
      return { ...prev, service: s };
    });
  }, []);

  const availableServices = useMemo<ServiceKey[]>(
    () => (state.isAdmin ? SERVICES : state.operatorServices),
    [state.isAdmin, state.operatorServices],
  );

  // Back-compat: single operator service (first one) — used only for display fallback.
  const operatorService: ServiceKey | null = state.operatorServices[0] ?? null;

  return { ...state, availableServices, operatorService, setService };
}
