// Тестовый ИИ-бот поддержки для Telegram (только для разрешённых Telegram ID).
import { generateResponse, AiProviderError, isAiConfigured } from "./ai-provider.server";
import { tgSendMessage, type BotKey } from "./telegram.server";
import { runExternalQueries } from "./external-db/client.server";
import { parseService } from "./services";

export const AI_TEST_TELEGRAM_IDS = new Set<number>([506205358]);

// Пока провайдер ИИ не настроен (нет AI_PROVIDER/AI_API_KEY/AI_MODEL), ИИ выключен
// для всех: тестовый пользователь получает обычный сценарий с оператором.
export function isAiTestUser(telegramUserId?: number | null): boolean {
  if (!isAiConfigured()) return false;
  return typeof telegramUserId === "number" && AI_TEST_TELEGRAM_IDS.has(telegramUserId);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = { from: (t: string) => any };

type AiDecision = {
  reply: string;
  wants_operator: boolean;
  confused: boolean;
  handoff_reason: string;
};

function extractOutputText(resp: unknown): string {
  const r = resp as {
    output_text?: string;
    output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  };
  if (typeof r.output_text === "string" && r.output_text.trim()) return r.output_text;
  const parts: string[] = [];
  for (const item of r.output ?? []) {
    for (const c of item.content ?? []) {
      if (c.type === "output_text" && typeof c.text === "string") parts.push(c.text);
    }
  }
  return parts.join("\n").trim();
}

async function loadKnowledgeContext(admin: Admin, service: string, topic: string | null): Promise<string> {
  const chunks: string[] = [];
  try {
    const { data: replies } = await admin
      .from("quick_replies")
      .select("title, body")
      .eq("service", service)
      .eq("is_global", true)
      .order("sort_order", { ascending: true })
      .limit(20);
    if (Array.isArray(replies) && replies.length > 0) {
      chunks.push(
        "Шаблоны ответов операторов:\n" +
          replies.map((r: { title: string; body: string }) => `- ${r.title}: ${r.body}`).join("\n"),
      );
    }
  } catch { /* ignore */ }

  try {
    let q = admin
      .from("support_tickets")
      .select("id, topic, subject")
      .eq("service", service)
      .eq("status", "closed")
      .order("closed_at", { ascending: false })
      .limit(8);
    if (topic) q = q.eq("topic", topic);
    const { data: tickets } = await q;
    const ids = (tickets ?? []).map((t: { id: string }) => t.id);
    if (ids.length > 0) {
      const { data: msgs } = await admin
        .from("support_messages")
        .select("ticket_id, sender, body")
        .in("ticket_id", ids)
        .order("created_at", { ascending: true })
        .limit(60);
      const byTicket = new Map<string, string[]>();
      for (const m of (msgs ?? []) as Array<{ ticket_id: string; sender: string; body: string }>) {
        if (!m.body?.trim()) continue;
        const arr = byTicket.get(m.ticket_id) ?? [];
        arr.push(`${m.sender === "operator" ? "Оператор" : "Клиент"}: ${m.body.slice(0, 300)}`);
        byTicket.set(m.ticket_id, arr);
      }
      const examples = Array.from(byTicket.values())
        .filter((lines) => lines.length >= 2)
        .slice(0, 5)
        .map((lines, i) => `Пример ${i + 1}:\n${lines.slice(0, 6).join("\n")}`);
      if (examples.length > 0) chunks.push("Решённые диалоги по этой теме:\n" + examples.join("\n\n"));
    }
  } catch { /* ignore */ }

  return chunks.join("\n\n");
}

async function loadExternalDbContext(service: string, telegramUserId: number): Promise<string> {
  try {
    const svc = parseService(service);
    const { configured, results } = await runExternalQueries(svc, telegramUserId, "summary");
    if (!configured || results.length === 0) return "Данных из внешней БД сервиса нет.";
    return JSON.stringify(results).slice(0, 2500);
  } catch {
    return "Не удалось получить данные из внешней БД сервиса.";
  }
}

export async function handleAiTelegramReply(params: {
  admin: Admin;
  bot: BotKey;
  chatId: number;
  telegramUserId: number;
  ticketId: string;
  service: string;
  topic: string | null;
}): Promise<boolean> {
  const { admin, bot, chatId, telegramUserId, ticketId, service, topic } = params;
  if (!isAiTestUser(telegramUserId)) return false;

  const { data: ticket } = await admin
    .from("support_tickets")
    .select("status, ai_handed_off, ai_operator_requests")
    .eq("id", ticketId)
    .maybeSingle();

  const t = ticket as { status: string; ai_handed_off: boolean; ai_operator_requests: number } | null;
  if (!t || t.status !== "open" || t.ai_handed_off) return false;

  const [{ data: history }, knowledge, dbContext] = await Promise.all([
    admin
      .from("support_messages")
      .select("sender, body")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true })
      .limit(20),
    loadKnowledgeContext(admin, service, topic),
    loadExternalDbContext(service, telegramUserId),
  ]);

  const dialogText = ((history ?? []) as Array<{ sender: string; body: string }>)
    .map((m) => `${m.sender === "operator" ? "Ассистент" : "Клиент"}: ${m.body}`)
    .join("\n");

  const instructions = [
    `Ты — ИИ-ассистент службы поддержки сервиса ${service}. Отвечай кратко, дружелюбно, по делу на русском языке.`,
    "Используй данные клиента из БД сервиса и примеры решённых диалогов. Не выдумывай факты, ключи, платежи или сроки, которых нет в данных.",
    `Текущее количество просьб клиента позвать оператора в этом тикете: ${t.ai_operator_requests}.`,
    "Если клиент просит позвать живого оператора/человека: поставь wants_operator=true. Если это 1-я просьба (сейчас счётчик 0), НЕ зови оператора сразу — вежливо скажи, что попробуешь помочь сам, и уточни вопрос. На 2-й просьбе оператор будет вызван автоматически.",
    "Если ты путаешься, не уверен в ответе, не хватает данных или нужно ручное действие оператора (возврат, ручная правка подписки и т.п.) — поставь confused=true и укажи короткую причину в handoff_reason.",
    knowledge ? `\n--- БАЗА ЗНАНИЙ ---\n${knowledge}` : "",
    `\n--- ДАННЫЕ КЛИЕНТА ИЗ БД СЕРВИСА ---\n${dbContext}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const resp = await generateResponse({
      instructions,
      input: `Тема обращения: ${topic ?? "не указана"}\n\nДиалог:\n${dialogText}`,
      text: {
        format: {
          type: "json_schema",
          name: "ai_support_reply",
          strict: true,
          schema: {
            type: "object",
            properties: {
              reply: { type: "string" },
              wants_operator: { type: "boolean" },
              confused: { type: "boolean" },
              handoff_reason: { type: "string" },
            },
            required: ["reply", "wants_operator", "confused", "handoff_reason"],
            additionalProperties: false,
          },
        },
      },
    });

    const raw = extractOutputText(resp);
    const parsed = JSON.parse(raw) as AiDecision;

    if (parsed.wants_operator) {
      const nextCount = (t.ai_operator_requests ?? 0) + 1;
      if (nextCount >= 2) {
        const msg = "Оператор скоро придёт и разберётся с задачей.";
        await admin
          .from("support_tickets")
          .update({
            ai_handed_off: true,
            ai_handoff_reason: "Клиент попросил оператора (2-я просьба)",
            ai_operator_requests: nextCount,
          })
          .eq("id", ticketId);
        await admin.from("support_messages").insert({ ticket_id: ticketId, sender: "operator", body: `[ИИ] ${msg}` });
        await tgSendMessage(bot, chatId, msg);
        return true;
      }
      await admin.from("support_tickets").update({ ai_operator_requests: nextCount }).eq("id", ticketId);
      const reply = parsed.reply?.trim() || "Постараюсь помочь вам сам — расскажите, пожалуйста, подробнее, что именно случилось?";
      await admin.from("support_messages").insert({ ticket_id: ticketId, sender: "operator", body: `[ИИ] ${reply}` });
      await tgSendMessage(bot, chatId, reply);
      return true;
    }

    if (parsed.confused) {
      const msg = "Передаю обращение оператору — он скоро придёт и разберётся с задачей.";
      await admin
        .from("support_tickets")
        .update({
          ai_handed_off: true,
          ai_handoff_reason: parsed.handoff_reason?.trim() || "ИИ не смог уверенно ответить",
        })
        .eq("id", ticketId);
      await admin.from("support_messages").insert({ ticket_id: ticketId, sender: "operator", body: `[ИИ] ${msg}` });
      await tgSendMessage(bot, chatId, msg);
      return true;
    }

    const reply = parsed.reply?.trim();
    if (!reply) return false;
    await admin.from("support_messages").insert({ ticket_id: ticketId, sender: "operator", body: `[ИИ] ${reply}` });
    await tgSendMessage(bot, chatId, reply);
    return true;
  } catch (err) {
    if (err instanceof AiProviderError) {
      console.error("[ai-support] AiProviderError", err.code, err.httpStatus, err.message);
    } else {
      console.error("[ai-support] error", err);
    }
    await admin
      .from("support_tickets")
      .update({ ai_handed_off: true, ai_handoff_reason: "Ошибка ИИ-ассистента" })
      .eq("id", ticketId);
    await tgSendMessage(bot, chatId, "Оператор скоро придёт и разберётся с задачей.");
    return true;
  }
}