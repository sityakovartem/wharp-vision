// Вызов модели ИИ напрямую у провайдера (вместо Lovable AI Gateway).
//
// Используется OpenAI Responses API (`POST {AI_BASE_URL}/responses`) — тот же
// формат запроса и ответа, что был у Lovable AI Gateway, поэтому логика
// ai-support.server.ts не меняется. Подходит любой провайдер, совместимый
// с Responses API.
//
// Переменные окружения (только на сервере):
//   AI_PROVIDER   — "openai"; пусто/не задано = ИИ выключен
//   AI_API_KEY    — ключ провайдера
//   AI_MODEL      — модель, например "gpt-5.1"
//   AI_BASE_URL   — необязательно, по умолчанию https://api.openai.com/v1
//   AI_TIMEOUT_MS — необязательно, по умолчанию 30000

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly code: "disabled" | "timeout" | "http" | "network",
    readonly httpStatus?: number,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

export function isAiConfigured(): boolean {
  return (
    (process.env.AI_PROVIDER ?? "").trim().toLowerCase() === "openai" &&
    !!process.env.AI_API_KEY &&
    !!process.env.AI_MODEL
  );
}

export type GenerateResponseParams = {
  instructions: string;
  input: string;
  text: { format: Record<string, unknown> };
};

export async function generateResponse(params: GenerateResponseParams): Promise<unknown> {
  if (!isAiConfigured()) throw new AiProviderError("AI provider is not configured", "disabled");

  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS) || 30_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        instructions: params.instructions,
        input: params.input,
        text: params.text,
        store: false,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      // Тело ответа не логируем целиком: там может быть часть диалога.
      throw new AiProviderError(`AI provider HTTP ${res.status}`, "http", res.status);
    }
    return await res.json();
  } catch (err) {
    if (err instanceof AiProviderError) throw err;
    if ((err as { name?: string })?.name === "AbortError") {
      throw new AiProviderError(`AI provider timeout after ${timeoutMs} ms`, "timeout");
    }
    throw new AiProviderError("AI provider request failed", "network");
  } finally {
    clearTimeout(timer);
  }
}
