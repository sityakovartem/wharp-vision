import { createFileRoute } from "@tanstack/react-router";
import { handleTelegramWebhook } from "@/lib/telegram-bot-handler.server";

export const Route = createFileRoute("/api/public/telegram/horda")({
  server: {
    handlers: {
      POST: async ({ request }) => handleTelegramWebhook("horda", "horda", request),
      GET: async () => new Response("OK"),
    },
  },
});
