import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/support/")({
  validateSearch: (s: Record<string, unknown>) => ({
    id:
      typeof s.id === "string"
        ? s.id
        : s.id != null
        ? String(s.id)
        : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/", search: { id: search.id } });
  },
});
