// MSK time formatting helpers
const MSK = "Europe/Moscow";

const ymdFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: MSK,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const hmFmt = new Intl.DateTimeFormat("ru-RU", {
  timeZone: MSK,
  hour: "2-digit",
  minute: "2-digit",
});

function ymd(d: Date) {
  return ymdFmt.format(d);
}

/** "HH:mm" if today in MSK, else "dd.MM HH:mm" (or "dd.MM.yyyy HH:mm" if other year). */
export function formatMskSmart(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (isNaN(d.getTime())) return "";
  const todayParts = ymd(new Date()).split(".");
  const dParts = ymd(d).split(".");
  const time = hmFmt.format(d);
  if (todayParts[0] === dParts[0] && todayParts[1] === dParts[1] && todayParts[2] === dParts[2]) {
    return time;
  }
  if (todayParts[2] === dParts[2]) {
    return `${dParts[0]}.${dParts[1]} ${time}`;
  }
  return `${dParts[0]}.${dParts[1]}.${dParts[2]} ${time}`;
}

/** Always "HH:mm" in MSK. */
export function formatMskTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (isNaN(d.getTime())) return "";
  return hmFmt.format(d);
}
