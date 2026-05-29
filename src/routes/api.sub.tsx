import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/api/sub")({
  validateSearch: (s: Record<string, unknown>) => ({
    id: typeof s.id === "string" ? s.id : s.id != null ? String(s.id) : "",
  }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/support",
      search: { id: search.id },
    });
  },
});
