import { createServerFn } from "@tanstack/react-start";
import { isServiceKey } from "@/lib/services";

type PublicAttachment = {
  url: string;
  path?: string;
  name: string;
  type: string;
  size: number;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertUuid(id: string): string {
  if (typeof id !== "string" || !UUID_RE.test(id)) {
    throw new Error("Invalid ticket id");
  }
  return id;
}

export const createPublicTicket = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      service: string;
      topic: string;
      subject: string | null;
      client_id: string | null;
      message: string;
    }) => {
      const service = isServiceKey(input.service) ? input.service : "wharp";
      const topic = (input.topic ?? "").trim().slice(0, 100);
      const message = (input.message ?? "").trim();
      if (!topic) throw new Error("Topic is required");
      if (!message || message.length > 4000) throw new Error("Invalid message");
      return {
        service,
        topic,
        subject: input.subject ? input.subject.trim().slice(0, 200) || null : null,
        client_id: input.client_id ? input.client_id.trim().slice(0, 200) || null : null,
        message,
      };
    },
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ticket, error: tErr } = await supabaseAdmin
      .from("support_tickets")
      .insert({
        subject: data.subject,
        topic: data.topic,
        client_id: data.client_id,
        service: data.service,
        source: "web",
      })
      .select("id")
      .single();
    if (tErr || !ticket) throw new Error(tErr?.message ?? "Failed to create ticket");

    const { error: mErr } = await supabaseAdmin.from("support_messages").insert({
      ticket_id: ticket.id,
      sender: "user",
      body: data.message,
    });
    if (mErr) throw new Error(mErr.message);

    return { id: ticket.id };
  });

export const getPublicTicket = createServerFn({ method: "GET" })
  .inputValidator((input: { ticketId: string }) => ({
    ticketId: assertUuid(input.ticketId),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ticket, error: tErr } = await supabaseAdmin
      .from("support_tickets")
      .select("id,status,rating,rating_comment")
      .eq("id", data.ticketId)
      .maybeSingle();
    if (tErr) throw new Error(tErr.message);
    if (!ticket) return { ticket: null, messages: [] };

    const { data: messages, error: mErr } = await supabaseAdmin
      .from("support_messages")
      .select("id,ticket_id,sender,body,created_at,attachments")
      .eq("ticket_id", data.ticketId)
      .order("created_at", { ascending: true });
    if (mErr) throw new Error(mErr.message);

    return { ticket, messages: messages ?? [] };
  });

export const sendPublicMessage = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { ticketId: string; body: string; attachments?: PublicAttachment[] }) => {
      const ticketId = assertUuid(input.ticketId);
      const body = (input.body ?? "").trim();
      const attachments = Array.isArray(input.attachments) ? input.attachments.slice(0, 5) : [];
      if (!body && attachments.length === 0) throw new Error("Empty message");
      if (body.length > 4000) throw new Error("Message too long");
      return { ticketId, body, attachments };
    },
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ticket, error: tErr } = await supabaseAdmin
      .from("support_tickets")
      .select("id,status")
      .eq("id", data.ticketId)
      .maybeSingle();
    if (tErr || !ticket) throw new Error("Ticket not found");
    if (ticket.status !== "open") throw new Error("Ticket is closed");

    const { data: msg, error: mErr } = await supabaseAdmin
      .from("support_messages")
      .insert({
        ticket_id: data.ticketId,
        sender: "user",
        body: data.body,
        attachments: data.attachments as never,
      })
      .select("id,ticket_id,sender,body,created_at,attachments")
      .single();
    if (mErr || !msg) throw new Error(mErr?.message ?? "Failed to send message");
    return { message: msg };
  });

export const closePublicTicket = createServerFn({ method: "POST" })
  .inputValidator((input: { ticketId: string }) => ({
    ticketId: assertUuid(input.ticketId),
  }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update({
        status: "closed",
        closed_at: now,
        updated_at: now,
        closed_by_kind: "client",
        closed_by_user_id: null,
      })
      .eq("id", data.ticketId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const ratePublicTicket = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { ticketId: string; rating: number; ratingComment: string | null }) => {
      const ticketId = assertUuid(input.ticketId);
      const rating = Math.round(Number(input.rating));
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Invalid rating");
      }
      const ratingComment = input.ratingComment ? input.ratingComment.trim().slice(0, 1000) || null : null;
      return { ticketId, rating, ratingComment };
    },
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("support_tickets")
      .update({
        rating: data.rating,
        rating_comment: data.ratingComment,
        rated_at: new Date().toISOString(),
      })
      .eq("id", data.ticketId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });