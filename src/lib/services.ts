export type ServiceKey = "wharp" | "horda";

export const SERVICES: ServiceKey[] = ["wharp", "horda"];

export const SERVICE_LABELS: Record<ServiceKey, string> = {
  wharp: "Wharp",
  horda: "Хорда",
};

export function isServiceKey(v: unknown): v is ServiceKey {
  return v === "wharp" || v === "horda";
}

export function parseService(v: unknown, fallback: ServiceKey = "wharp"): ServiceKey {
  return isServiceKey(v) ? v : fallback;
}
