export type ServiceKey = "wharp" | "horda" | "hit" | "polus";

export const SERVICES: ServiceKey[] = ["wharp", "horda", "hit", "polus"];

export const SERVICE_LABELS: Record<ServiceKey, string> = {
  wharp: "Wharp",
  horda: "Хорда",
  hit: "✊hitvpn",
  polus: "Полюс",
};


export function isServiceKey(v: unknown): v is ServiceKey {
  return v === "wharp" || v === "horda" || v === "hit" || v === "polus";
}

export function parseService(v: unknown, fallback: ServiceKey = "wharp"): ServiceKey {
  return isServiceKey(v) ? v : fallback;
}

/**
 * How the client_id should be shown in the admin panel for each service.
 * - wharp: device id needs cleaning (strip dashes, cap at 12 chars).
 * - horda / hit / polus: pass-through, show the full id as supplied.
 */
export function formatClientId(raw: string | null | undefined, service: ServiceKey): string {
  if (!raw) return "";
  if (service === "wharp") return raw.replace(/-/g, "").slice(0, 12);
  return raw;
}
