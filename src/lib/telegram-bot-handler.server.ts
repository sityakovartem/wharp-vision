// Shared Telegram webhook handler for all bots. Server-only.
import { timingSafeEqual } from "crypto";
import {
  deriveWebhookSecret,
  getBotToken,
  tgSendMessage,
  tgAnswerCallback,
  tgEditReplyMarkup,
  tgGetFilePath,
  tgDownloadFile,
  topicsKeyboard,
  chattingKeyboard,
  removeKeyboard,
  ratingKeyboard,
  BOT_LABEL,
  BOT_SERVICE,
  type BotKey,
} from "./telegram.server";
import { topicsFor } from "./topics";
import {
  isAiEnabledFor,
  isAiEnabledForTicket,
  claimAiPilotSlot,
  scheduleAiReply,
  handleCallOperatorButton,
  handleCallOperatorRequest,
} from "./ai-support.server";
import { CALL_OPERATOR_BUTTON } from "./telegram.server";

const CLOSE_BUTTON = "❌ Закрыть обращение";

// Клиент пришёл по ссылке с меткой wharp (t.me/<бот>?start=wharp) — обращение уйдёт в Wharp.
function isWharpSession(session: { start_param: string | null } | null | undefined): boolean {
  return session?.start_param === "wharp";
}

// Название сервиса в приветствии бота: для метки wharp — «Wharp», иначе название самого бота.
function greetingLabel(bot: BotKey, session: Session | null): string {
  return isWharpSession(session) ? "Wharp" : BOT_LABEL[bot];
}

// Сервис, в который уйдёт обращение из этого чата (по метке в ссылке или по самому боту).
function sessionService(
  bot: BotKey,
  session: { start_param: string | null } | null | undefined,
): string {
  const startParam = session?.start_param ?? null;
  if (startParam === "wharp") return "wharp";
  if (bot === "hit" && startParam === "polus") return "polus";
  return BOT_SERVICE[bot];
}

async function getSortedTopics(admin: Admin, service: string): Promise<string[]> {
  const list = topicsFor(service);
  try {
    const { data } = await admin.from("support_tickets").select("topic");
    const counts: Record<string, number> = {};
    for (const row of (data ?? []) as Array<{ topic: string | null }>) {
      if (row.topic) counts[row.topic] = (counts[row.topic] ?? 0) + 1;
    }
    const rest = list.filter((t) => t !== "Другая");
    rest.sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
    return [...rest, "Другая"];
  } catch {
    return [...list];
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

type TgUser = {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
};

type TgPhotoSize = { file_id: string; file_size?: number; width?: number; height?: number };
type TgDocLike = { file_id: string; file_name?: string; mime_type?: string; file_size?: number };

type TgMessage = {
  message_id: number;
  chat: { id: number };
  from?: TgUser;
  text?: string;
  caption?: string;
  photo?: TgPhotoSize[];
  document?: TgDocLike;
  video?: TgDocLike & { duration?: number };
  animation?: TgDocLike;
  voice?: TgDocLike & { duration?: number };
  audio?: TgDocLike & { duration?: number; title?: string };
  video_note?: TgDocLike;
  sticker?: TgDocLike;
};

type TgCallback = {
  id: string;
  from?: TgUser;
  message?: TgMessage;
  data?: string;
};

type Session = {
  chat_id: number;
  bot: string;
  state: string;
  topic: string | null;
  rated_ticket_id: string | null;
  start_param: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = { from: (t: string) => any };

function displayName(u?: TgUser): string {
  if (!u) return "—";
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
  return u.username ? `@${u.username}` : name || String(u.id);
}

async function upsertSubscriber(
  admin: Admin,
  bot: BotKey,
  chatId: number,
  user?: TgUser,
): Promise<void> {
  try {
    await admin.from("telegram_subscribers").upsert(
      {
        chat_id: chatId,
        bot,
        username: user?.username ?? null,
        first_name: user?.first_name ?? null,
        last_name: user?.last_name ?? null,
        blocked: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "chat_id,bot" },
    );
  } catch (err) {
    console.error("[tg] subscriber upsert error", err);
  }
}

async function markBlocked(admin: Admin, bot: BotKey, chatId: number): Promise<void> {
  try {
    await admin
      .from("telegram_subscribers")
      .update({ blocked: true, updated_at: new Date().toISOString() })
      .eq("chat_id", chatId)
      .eq("bot", bot);
  } catch {
    /* ignore */
  }
}

async function getSession(admin: Admin, bot: BotKey, chatId: number): Promise<Session | null> {
  const { data } = await admin
    .from("telegram_sessions")
    .select("*")
    .eq("chat_id", chatId)
    .eq("bot", bot)
    .maybeSingle();
  return (data as Session | null) ?? null;
}

async function setSession(
  admin: Admin,
  bot: BotKey,
  chatId: number,
  patch: Partial<Omit<Session, "chat_id" | "bot">>,
): Promise<void> {
  const row: Record<string, unknown> = {
    chat_id: chatId,
    bot,
    state: patch.state ?? "idle",
    topic: patch.topic ?? null,
    rated_ticket_id: patch.rated_ticket_id ?? null,
    updated_at: new Date().toISOString(),
  };
  if (patch.start_param !== undefined) row.start_param = patch.start_param;
  await admin.from("telegram_sessions").upsert(row, { onConflict: "chat_id,bot" });
}

async function findOpenTicket(
  admin: Admin,
  bot: BotKey,
  chatId: number,
): Promise<{ id: string } | null> {
  const { data } = await admin
    .from("support_tickets")
    .select("id")
    .eq("telegram_chat_id", chatId)
    .eq("telegram_bot", bot)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { id: string } | null) ?? null;
}

async function startFlow(admin: Admin, bot: BotKey, chatId: number): Promise<void> {
  const session = await getSession(admin, bot, chatId);
  await setSession(admin, bot, chatId, { state: "awaiting_topic" });
  const topics = await getSortedTopics(admin, sessionService(bot, session));
  await tgSendMessage(
    bot,
    chatId,
    `Здравствуйте! Вы обратились в тех. поддержку ${greetingLabel(bot, session)}\n\nВыберите тему обращения:`,
    { reply_markup: topicsKeyboard(topics) },
  );
}

async function warnAlreadyOpen(bot: BotKey, chatId: number): Promise<void> {
  await tgSendMessage(
    bot,
    chatId,
    "У вас уже есть открытое обращение. Сначала закройте его — кнопкой «❌ Закрыть обращение» ниже или командой /close.",
    { reply_markup: chattingKeyboard() },
  );
}

type Attachment = { url: string; path?: string; name: string; type: string; size: number };

type ExtractedMedia = {
  file_id: string;
  suggested_name: string;
  mime_hint?: string;
};

function extractMedia(msg: TgMessage): ExtractedMedia | null {
  if (msg.photo && msg.photo.length > 0) {
    const largest = msg.photo.reduce((a, b) =>
      (a.file_size ?? (a.width ?? 0) * (a.height ?? 0)) >
      (b.file_size ?? (b.width ?? 0) * (b.height ?? 0))
        ? a
        : b,
    );
    return { file_id: largest.file_id, suggested_name: "photo.jpg", mime_hint: "image/jpeg" };
  }
  if (msg.document)
    return {
      file_id: msg.document.file_id,
      suggested_name: msg.document.file_name || "document",
      mime_hint: msg.document.mime_type,
    };
  if (msg.video)
    return {
      file_id: msg.video.file_id,
      suggested_name: msg.video.file_name || "video.mp4",
      mime_hint: msg.video.mime_type || "video/mp4",
    };
  if (msg.animation)
    return {
      file_id: msg.animation.file_id,
      suggested_name: msg.animation.file_name || "animation.mp4",
      mime_hint: msg.animation.mime_type || "video/mp4",
    };
  if (msg.voice)
    return {
      file_id: msg.voice.file_id,
      suggested_name: "voice.ogg",
      mime_hint: msg.voice.mime_type || "audio/ogg",
    };
  if (msg.audio)
    return {
      file_id: msg.audio.file_id,
      suggested_name: msg.audio.file_name || "audio",
      mime_hint: msg.audio.mime_type || "audio/mpeg",
    };
  if (msg.video_note)
    return {
      file_id: msg.video_note.file_id,
      suggested_name: "video_note.mp4",
      mime_hint: "video/mp4",
    };
  if (msg.sticker)
    return {
      file_id: msg.sticker.file_id,
      suggested_name: "sticker.webp",
      mime_hint: "image/webp",
    };
  return null;
}

async function uploadTgMedia(
  admin: Admin,
  bot: BotKey,
  ticketId: string,
  media: ExtractedMedia,
): Promise<Attachment | null> {
  try {
    const filePath = await tgGetFilePath(bot, media.file_id);
    if (!filePath) return null;
    const downloaded = await tgDownloadFile(bot, filePath);
    if (!downloaded) return null;
    const contentType = media.mime_hint || downloaded.contentType || "application/octet-stream";
    const extFromPath = filePath.includes(".") ? filePath.split(".").pop() : null;
    const extFromName = media.suggested_name.includes(".")
      ? media.suggested_name.split(".").pop()
      : null;
    const ext = (extFromName || extFromPath || "bin").toLowerCase();
    const objectPath = `${ticketId}/${crypto.randomUUID()}.${ext}`;
    const bucket = (
      admin as unknown as {
        storage: {
          from: (b: string) => {
            upload: (
              p: string,
              data: ArrayBuffer | Uint8Array | Blob,
              o?: { contentType?: string; upsert?: boolean },
            ) => Promise<{ error: unknown }>;
            getPublicUrl: (p: string) => { data: { publicUrl: string } };
          };
        };
      }
    ).storage.from("support-attachments");
    const { error: upErr } = await bucket.upload(objectPath, new Uint8Array(downloaded.bytes), {
      contentType,
      upsert: false,
    });
    if (upErr) {
      console.error(`[tg/${bot}] media upload error`, upErr);
      return null;
    }
    const { data: pub } = bucket.getPublicUrl(objectPath);
    return {
      url: pub.publicUrl,
      path: objectPath,
      name: media.suggested_name,
      type: contentType,
      size: downloaded.bytes.byteLength,
    };
  } catch (err) {
    console.error(`[tg/${bot}] media processing error`, err);
    return null;
  }
}

async function handleMessage(
  admin: Admin,
  bot: BotKey,
  service: string,
  msg: TgMessage,
): Promise<void> {
  const chatId = msg.chat.id;
  const user = msg.from;
  await upsertSubscriber(admin, bot, chatId, user);
  const text = (msg.text ?? msg.caption ?? "").trim();
  const isStart = text === "/start" || text.startsWith("/start ");
  const isClose = text === "/close" || text === CLOSE_BUTTON;

  if (isStart) {
    const startPayload = text.startsWith("/start ") ? text.slice(7).trim() : "";
    if (startPayload) {
      await setSession(admin, bot, chatId, { state: "idle", start_param: startPayload });
    }
    const open = await findOpenTicket(admin, bot, chatId);
    if (open) {
      await warnAlreadyOpen(bot, chatId);
      await setSession(admin, bot, chatId, { state: "chatting" });
      return;
    }
    await startFlow(admin, bot, chatId);
    return;
  }

  if (isClose) {
    const open = await findOpenTicket(admin, bot, chatId);
    if (open) {
      await admin
        .from("support_tickets")
        .update({
          status: "closed",
          closed_at: new Date().toISOString(),
          closed_by_kind: "client",
          closed_by_user_id: null,
        })
        .eq("id", open.id);
      await tgSendMessage(bot, chatId, "Обращение закрыто. Спасибо!", {
        reply_markup: removeKeyboard(),
      });
      await tgSendMessage(bot, chatId, "Пожалуйста, оцените работу оператора:", {
        reply_markup: ratingKeyboard(open.id),
      });
      await setSession(admin, bot, chatId, {
        state: "awaiting_rating",
        rated_ticket_id: open.id,
      });
    } else {
      await tgSendMessage(
        bot,
        chatId,
        "Нет открытых обращений. Нажмите /start, чтобы создать новое.",
      );
    }
    return;
  }

  if (text === CALL_OPERATOR_BUTTON) {
    const open = await findOpenTicket(admin, bot, chatId);
    if (open) {
      await handleCallOperatorRequest({ admin, bot, chatId, ticketId: open.id });
    } else {
      await tgSendMessage(
        bot,
        chatId,
        "Нет открытых обращений. Нажмите /start, чтобы создать новое.",
        {
          reply_markup: removeKeyboard(),
        },
      );
    }
    return;
  }

  const session = await getSession(admin, bot, chatId);
  const state = session?.state ?? "idle";

  if (state === "idle") {
    const open = await findOpenTicket(admin, bot, chatId);
    if (open) {
      await warnAlreadyOpen(bot, chatId);
      await setSession(admin, bot, chatId, { state: "chatting" });
      return;
    }
    await startFlow(admin, bot, chatId);
    return;
  }

  if (state === "awaiting_topic") {
    const matched = topicsFor(sessionService(bot, session)).find(
      (t) => t.toLowerCase() === text.toLowerCase(),
    );
    if (matched && matched !== "Другая") {
      await setSession(admin, bot, chatId, { state: "awaiting_message", topic: matched });
      await tgSendMessage(
        bot,
        chatId,
        `Тема: «${matched}».\nТеперь подробно опишите проблему одним сообщением.`,
      );
      return;
    }
    await tgSendMessage(bot, chatId, "Пожалуйста, выберите тему кнопкой ниже.", {
      reply_markup: topicsKeyboard(await getSortedTopics(admin, sessionService(bot, session))),
    });
    return;
  }

  if (state === "awaiting_custom_topic") {
    if (!text) {
      await tgSendMessage(bot, chatId, "Опишите тему текстом.");
      return;
    }
    const topic = text.slice(0, 100);
    await setSession(admin, bot, chatId, { state: "awaiting_message", topic });
    await tgSendMessage(
      bot,
      chatId,
      `Тема: «${topic}».\nТеперь подробно опишите проблему одним сообщением.`,
    );
    return;
  }

  if (state === "awaiting_message") {
    const media = extractMedia(msg);
    if (!text && !media) {
      await tgSendMessage(bot, chatId, "Опишите проблему текстом или пришлите файл/фото.");
      return;
    }
    const already = await findOpenTicket(admin, bot, chatId);
    if (already) {
      await warnAlreadyOpen(bot, chatId);
      await setSession(admin, bot, chatId, { state: "chatting" });
      return;
    }

    const topic = session?.topic ?? "Telegram";
    const subject = (text || (media ? `[${media.suggested_name}]` : "")).slice(0, 80) || "Вложение";
    // Метки в ссылке на бота (t.me/<бот>?start=<метка>) переносят обращение в другой сервис:
    // - /start wharp (в любом боте) → сервис Wharp;
    // - /start polus (только бот HitVPN) → сервис Полюс (доступ только у админов);
    // без метки обращение остаётся в сервисе самого бота.
    const effectiveService = sessionService(bot, session);
    const { data: created, error: insErr } = await admin
      .from("support_tickets")
      .insert({
        service: effectiveService,
        source: "telegram",
        telegram_chat_id: chatId,
        telegram_user_id: user?.id ?? null,
        telegram_username: user?.username ?? null,
        telegram_bot: bot,
        client_id: displayName(user),
        subject,
        topic,
        status: "open",
      })
      .select("id")
      .single();

    if (insErr || !created) {
      console.error(`[tg/${bot}] ticket insert error`, insErr);
      await tgSendMessage(bot, chatId, "Не удалось создать обращение. Попробуйте позже.");
      return;
    }
    let attachments: Attachment[] = [];
    if (media) {
      const att = await uploadTgMedia(admin, bot, created.id, media);
      if (att) attachments = [att];
      else {
        await tgSendMessage(
          bot,
          chatId,
          "Не удалось загрузить фото/файл. Попробуйте отправить его ещё раз.",
        );
        if (!text) return;
      }
    }
    const { data: firstMsg } = await admin
      .from("support_messages")
      .insert({
        ticket_id: created.id,
        sender: "user",
        body: text,
        attachments,
      })
      .select("id")
      .single();
    await setSession(admin, bot, chatId, { state: "chatting", topic });
    if (
      user?.id &&
      ((await isAiEnabledFor(admin, user.id)) || (await claimAiPilotSlot(admin, created.id)))
    ) {
      await tgSendMessage(
        bot,
        chatId,
        // Кнопка «Позвать оператора» появляется вместе с первым ответом ИИ: раньше клиенты
        // жали её сразу, не дождавшись ответа (через несколько секунд).
        "✅ Обращение создано. Сейчас отвечу.",
        { reply_markup: chattingKeyboard() },
      );
      scheduleAiReply({
        admin,
        bot,
        chatId,
        telegramUserId: user.id,
        ticketId: created.id,
        messageId: (firstMsg as { id: string } | null)?.id ?? null,
        service: effectiveService,
        topic,
      });
      return;
    }
    await tgSendMessage(
      bot,
      chatId,
      "✅ Обращение создано. Оператор скоро ответит — пишите сюда любые уточнения.\n\nКнопкой ниже вы можете закрыть обращение в любой момент.",
      { reply_markup: chattingKeyboard() },
    );
    return;
  }

  if (state === "chatting") {
    const media = extractMedia(msg);
    if (!text && !media) {
      await tgSendMessage(bot, chatId, "Отправьте текст, фото или файл.");
      return;
    }
    const open = await findOpenTicket(admin, bot, chatId);
    if (!open) {
      await startFlow(admin, bot, chatId);
      return;
    }
    let attachments: Attachment[] = [];
    if (media) {
      const att = await uploadTgMedia(admin, bot, open.id, media);
      if (att) attachments = [att];
      else {
        await tgSendMessage(
          bot,
          chatId,
          "Не удалось загрузить фото/файл. Попробуйте отправить его ещё раз.",
        );
        if (!text) return;
      }
    }
    const { data: newMsg } = await admin
      .from("support_messages")
      .insert({
        ticket_id: open.id,
        sender: "user",
        body: text,
        attachments,
      })
      .select("id")
      .single();
    if (user?.id && (await isAiEnabledForTicket(admin, user.id, open.id))) {
      const { data: t } = await admin
        .from("support_tickets")
        .select("service, topic")
        .eq("id", open.id)
        .maybeSingle();
      const tk = t as { service: string; topic: string | null } | null;
      scheduleAiReply({
        admin,
        bot,
        chatId,
        telegramUserId: user.id,
        ticketId: open.id,
        messageId: (newMsg as { id: string } | null)?.id ?? null,
        service: tk?.service ?? service,
        topic: tk?.topic ?? session?.topic ?? null,
      });
    }
    return;
  }

  if (state === "auto_closed") {
    await tgSendMessage(
      bot,
      chatId,
      "Обращение закрыто автоматически. Нажмите «🔄 Возобновить» в сообщении выше, чтобы продолжить, или /start для нового обращения.",
    );
    return;
  }

  if (state === "awaiting_rating") {
    if (session?.rated_ticket_id && text) {
      const { data: t } = await admin
        .from("support_tickets")
        .select("rating")
        .eq("id", session.rated_ticket_id)
        .maybeSingle();
      if ((t as { rating: number | null } | null)?.rating) {
        await admin
          .from("support_tickets")
          .update({ rating_comment: text.slice(0, 1000) })
          .eq("id", session.rated_ticket_id);
        await tgSendMessage(
          bot,
          chatId,
          "Спасибо за отзыв! Нажмите /start, чтобы создать новое обращение.",
        );
        await setSession(admin, bot, chatId, { state: "idle" });
        return;
      }
    }
    await tgSendMessage(bot, chatId, "Нажмите /start, чтобы создать новое обращение.");
    return;
  }
}

async function handleCallback(
  admin: Admin,
  bot: BotKey,
  service: string,
  cb: TgCallback,
): Promise<void> {
  const data = cb.data ?? "";
  const chatId = cb.message?.chat?.id;
  const messageId = cb.message?.message_id;
  if (!chatId || !messageId) {
    await tgAnswerCallback(bot, cb.id);
    return;
  }

  if (data.startsWith("topicpg:")) {
    const rest = data.slice("topicpg:".length);
    if (rest === "noop") {
      await tgAnswerCallback(bot, cb.id);
      return;
    }
    const page = Number(rest);
    if (!Number.isFinite(page)) {
      await tgAnswerCallback(bot, cb.id);
      return;
    }
    await tgEditReplyMarkup(
      bot,
      chatId,
      messageId,
      topicsKeyboard(
        await getSortedTopics(admin, sessionService(bot, await getSession(admin, bot, chatId))),
        page,
      ),
    );
    await tgAnswerCallback(bot, cb.id);
    return;
  }

  if (data.startsWith("topic:")) {
    const idx = Number(data.slice("topic:".length));
    const sortedTopics = await getSortedTopics(
      admin,
      sessionService(bot, await getSession(admin, bot, chatId)),
    );
    const topic = sortedTopics[idx];
    if (!topic) {
      await tgAnswerCallback(bot, cb.id, "Неизвестная тема");
      return;
    }
    await tgAnswerCallback(bot, cb.id, topic);
    await tgEditReplyMarkup(bot, chatId, messageId, null);
    if (topic === "Другая") {
      await setSession(admin, bot, chatId, { state: "awaiting_custom_topic" });
      await tgSendMessage(bot, chatId, "Опишите тему обращения одним коротким сообщением.");
    } else {
      await setSession(admin, bot, chatId, { state: "awaiting_message", topic });
      await tgSendMessage(
        bot,
        chatId,
        `Тема: «${topic}».\nТеперь подробно опишите проблему одним сообщением.`,
      );
    }
    return;
  }

  if (data.startsWith("rate:")) {
    const [, ticketId, nStr] = data.split(":");
    const n = Number(nStr);
    if (!ticketId || !Number.isFinite(n) || n < 1 || n > 5) {
      await tgAnswerCallback(bot, cb.id, "Неверная оценка");
      return;
    }
    await admin.from("support_tickets").update({ rating: n }).eq("id", ticketId);
    await tgAnswerCallback(bot, cb.id, `Оценка: ${n}`);
    await tgEditReplyMarkup(bot, chatId, messageId, null);
    await tgSendMessage(
      bot,
      chatId,
      `Спасибо за оценку (${"⭐".repeat(n)})!\n\nЕсли хотите оставить комментарий — напишите его одним сообщением. Или нажмите /start, чтобы создать новое обращение.`,
    );
    await setSession(admin, bot, chatId, {
      state: "awaiting_rating",
      rated_ticket_id: ticketId,
    });
    return;
  }

  if (data.startsWith("resume:")) {
    const ticketId = data.slice("resume:".length);
    const { data: old } = await admin
      .from("support_tickets")
      .select("topic")
      .eq("id", ticketId)
      .maybeSingle();
    const topic = (old as { topic: string | null } | null)?.topic ?? "Возобновлено";

    const { error: updErr } = await admin
      .from("support_tickets")
      .update({
        status: "open",
        closed_at: null,
        closed_by_kind: null,
        closed_by_user_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", ticketId);
    if (updErr) {
      console.error(`[tg/${bot}] resume update error`, updErr);
      await tgAnswerCallback(bot, cb.id, "Не удалось возобновить");
      return;
    }
    await admin.from("support_messages").insert({
      ticket_id: ticketId,
      sender: "user",
      body: `(обращение возобновлено пользователем)`,
    });
    await tgAnswerCallback(bot, cb.id, "Возобновлено");
    await tgEditReplyMarkup(bot, chatId, messageId, null);
    await setSession(admin, bot, chatId, { state: "chatting", topic });
    await tgSendMessage(
      bot,
      chatId,
      "✅ Обращение возобновлено. Опишите, что осталось решить — оператор скоро ответит.",
      { reply_markup: chattingKeyboard() },
    );
    return;
  }

  if (data.startsWith("aiop:")) {
    const note = await handleCallOperatorButton({
      admin,
      bot,
      chatId,
      messageId,
      ticketId: data.slice("aiop:".length),
    });
    await tgAnswerCallback(bot, cb.id, note);
    return;
  }

  if (data.startsWith("confirm_close:")) {
    const ticketId = data.slice("confirm_close:".length);
    await tgAnswerCallback(bot, cb.id, "Закрыто");
    await tgEditReplyMarkup(bot, chatId, messageId, null);
    await tgSendMessage(bot, chatId, "Пожалуйста, оцените работу оператора:", {
      reply_markup: ratingKeyboard(ticketId),
    });
    await setSession(admin, bot, chatId, {
      state: "awaiting_rating",
      rated_ticket_id: ticketId,
    });
    return;
  }

  await tgAnswerCallback(bot, cb.id);
}

export async function handleTelegramWebhook(
  bot: BotKey,
  service: string,
  request: Request,
): Promise<Response> {
  let token: string;
  try {
    token = await getBotToken(bot);
  } catch (err) {
    console.error(err);
    return new Response("Bot not configured", { status: 503 });
  }

  const expected = deriveWebhookSecret(token);
  const actual = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
  if (!safeEqual(actual, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const update = (await request.json().catch(() => null)) as {
    update_id?: number;
    message?: TgMessage;
    edited_message?: TgMessage;
    callback_query?: TgCallback;
    my_chat_member?: {
      chat: { id: number };
      new_chat_member?: { status?: string };
    };
  } | null;
  if (!update) return Response.json({ ok: true });

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as unknown as Admin;

  try {
    if (update.my_chat_member) {
      const status = update.my_chat_member.new_chat_member?.status;
      if (status === "kicked" || status === "left") {
        await markBlocked(admin, bot, update.my_chat_member.chat.id);
      }
    } else if (update.callback_query) {
      await handleCallback(admin, bot, service, update.callback_query);
    } else {
      const msg = update.message ?? update.edited_message;
      if (msg?.chat?.id) await handleMessage(admin, bot, service, msg);
    }
  } catch (err) {
    console.error(`[tg/${bot}] handler error`, err);
  }

  return Response.json({ ok: true });
}
