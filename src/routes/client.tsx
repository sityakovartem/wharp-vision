import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/client")({
  validateSearch: (s: Record<string, unknown>) => {
    const raw = s.client ?? s.id;
    return {
      client: typeof raw === "string" ? raw : raw != null ? String(raw) : "",
    };
  },
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search: { client: search.client, service: "wharp" as const } });
  },
});
