import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isServiceKey, parseService, type ServiceKey } from "@/lib/services";

const LS_KEY = "admin-service";

type State = {
  ready: boolean;
  isAdmin: boolean;
  /** Operator's fixed service (null for admins). */
  operatorService: ServiceKey | null;
  /** Active service used for filtering — admins can change. */
  service: ServiceKey;
};

export function useCurrentService() {
  const [state, setState] = useState<State>({
    ready: false,
    isAdmin: false,
    operatorService: null,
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
      const opRow = list.find((r) => r.role === "operator");
      const opService = opRow && isServiceKey(opRow.service) ? (opRow.service as ServiceKey) : null;

      let active: ServiceKey;
      if (isAdmin) {
        const stored = typeof window !== "undefined" ? window.localStorage.getItem(LS_KEY) : null;
        active = parseService(stored, "wharp");
      } else {
        active = opService ?? "wharp";
      }

      setState({ ready: true, isAdmin, operatorService: opService, service: active });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setService = useCallback((s: ServiceKey) => {
    setState((prev) => {
      if (!prev.isAdmin) return prev;
      if (typeof window !== "undefined") window.localStorage.setItem(LS_KEY, s);
      return { ...prev, service: s };
    });
  }, []);

  return { ...state, setService };
}
