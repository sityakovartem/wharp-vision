import { createServerFn } from "@tanstack/react-start";

export const getTopicCounts = createServerFn({ method: "GET" }).handler(
  async () => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const { data, error } = await supabaseAdmin
      .from("support_tickets")
      .select("topic");
    if (error) throw error;
    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      const t = (row as { topic: string | null }).topic;
      if (!t) continue;
      counts[t] = (counts[t] ?? 0) + 1;
    }
    return counts;
  },
);
