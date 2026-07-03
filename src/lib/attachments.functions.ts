import { createServerFn } from "@tanstack/react-start";

type Attachment = { url?: string; path?: string; name?: string; type?: string; size?: number };

const ATTACHMENTS_BUCKET = "support-attachments";
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;

function objectPathFromAttachment(a: Attachment): string | null {
  if (a.path && !a.path.includes("..")) return a.path.replace(/^\/+/, "");
  if (!a.url) return null;

  const markers = [
    `/${ATTACHMENTS_BUCKET}/`,
    `/object/public/${ATTACHMENTS_BUCKET}/`,
    `/object/sign/${ATTACHMENTS_BUCKET}/`,
  ];
  for (const marker of markers) {
    const idx = a.url.indexOf(marker);
    if (idx === -1) continue;
    return decodeURIComponent(a.url.slice(idx + marker.length).split("?")[0]).replace(/^\/+/, "");
  }

  return null;
}

function asAttachments(value: unknown): Attachment[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is Attachment => !!v && typeof v === "object");
}

export const resolveTicketAttachmentUrls = createServerFn({ method: "POST" })
  .inputValidator((data: { ticketId: string }) => {
    if (!data?.ticketId || typeof data.ticketId !== "string") {
      throw new Error("ticketId is required");
    }
    return { ticketId: data.ticketId };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("support_messages")
      .select("attachments")
      .eq("ticket_id", data.ticketId);
    if (error) throw error;

    const result: Record<string, string> = {};
    const seen = new Set<string>();

    for (const row of rows ?? []) {
      for (const attachment of asAttachments(row.attachments)) {
        const objectPath = objectPathFromAttachment(attachment);
        if (!objectPath || seen.has(objectPath)) continue;
        seen.add(objectPath);

        const { data: signed, error: signError } = await supabaseAdmin.storage
          .from(ATTACHMENTS_BUCKET)
          .createSignedUrl(objectPath, SIGNED_URL_TTL_SECONDS);
        if (signError || !signed?.signedUrl) continue;

        if (attachment.url) result[attachment.url] = signed.signedUrl;
        if (attachment.path) result[attachment.path] = signed.signedUrl;
      }
    }

    return result;
  });
