export const TOPICS: readonly string[] = [
  "Не работает ВПН",
  "Не работает обход",
  "Не работает ChatGPT",
  "Не работает Gemini",
  "Не работает Claude",
  "Не работает ИИ",
  "Не могу оплатить",
  "Низкая скорость",
  "Не открываются сайты",
  "Не работает YouTube",
  "Не работают соцсети (Instagram, Facebook)",
  "Не работает Telegram",
  "Не работает WhatsApp",
  "Проблема с подключением",
  "Постоянные обрывы соединения",
  "Не подключается на iPhone / iPad",
  "Не подключается на Android",
  "Не подключается на Windows",
  "Не подключается на macOS",
  "Проблема с роутером",
  "Не приходит чек / квитанция",
  "Не продлилась подписка",
  "Сменить тариф",
  "Продлить подписку",
  "Перенести подписку на другое устройство",
  "Вопрос по конфиденциальности",
  "Сотрудничество",
  "Другая",
];

// Темы, которые не показываем клиентам отдельных сервисов (по просьбе Артёма:
// у Wharp и HitVPN нет «обхода»). Хорда и Полюс видят полный список.
const HIDE_BYPASS: readonly string[] = ["wharp", "hit"];
const BYPASS_TOPIC = "Не работает обход";

/** Список тем для конкретного сервиса (для Wharp и HitVPN без темы про обход). */
export function topicsFor(service: string | null | undefined): readonly string[] {
  if (service && HIDE_BYPASS.includes(service)) return TOPICS.filter((t) => t !== BYPASS_TOPIC);
  return TOPICS;
}
