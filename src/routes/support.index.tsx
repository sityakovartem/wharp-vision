import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/support/")({
  validateSearch: (s: Record<string, unknown>) => {
    const raw = s.client ?? s.id;
    return {
      client:
        typeof raw === "string"
          ? raw
          : raw != null
          ? String(raw)
          : undefined,
    };
  },
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search: { client: search.client } });
  },
});
