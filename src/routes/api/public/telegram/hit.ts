import { createFileRoute } from "@tanstack/react-router";
import { handleTelegramWebhook } from "@/lib/telegram-bot-handler.server";

export const Route = createFileRoute("/api/public/telegram/hit")({
  server: {
    handlers: {
      POST: async ({ request }) => handleTelegramWebhook("hit", "hit", request),
      GET: async () => new Response("OK"),
    },
  },
});
