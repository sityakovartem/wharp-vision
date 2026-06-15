import { createFileRoute, redirect } from "@tanstack/react-router";
import { parseService, type ServiceKey } from "@/lib/services";

export const Route = createFileRoute("/support/")({
  validateSearch: (s: Record<string, unknown>) => {
    const raw = s.client ?? s.id;
    const rawAuto = s.auto;
    return {
      client:
        typeof raw === "string"
          ? raw
          : raw != null
          ? String(raw)
          : undefined,
      service: parseService(s.service, "wharp") as ServiceKey,
      auto:
        rawAuto === "1" || rawAuto === "true" || rawAuto === true,
    };
  },
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search: { client: search.client, service: search.service, auto: search.auto } });
  },
});
