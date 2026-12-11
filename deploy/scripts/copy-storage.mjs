// Копирование файлов Storage из старого проекта (Lovable Cloud) в новый Supabase.
//
// Список файлов берётся из storage.objects НОВОЙ базы (метаданные перенесены
// import-lovable-db.sh). Каждый файл скачивается из старого проекта по
// публичной ссылке и загружается в новый под тем же ключом и MIME-типом.
// Уже перенесённые файлы того же размера пропускаются — повторный запуск
// докопирует только новые (delta перед переключением).
//
// Запуск (см. MIGRATION_RUNBOOK.md, этап 5):
//   docker run --rm --network supabase_default \
//     -e OLD_SUPABASE_URL=https://<old-ref>.supabase.co \
//     -e NEW_SUPABASE_URL=http://kong:8000 \
//     -e NEW_SERVICE_ROLE_KEY=... -e NEW_SECRET_KEY=... \
//     -v /opt/wharp/app/deploy/scripts:/scripts:ro -v /opt/wharp/migration:/work \
//     node:22-slim node /scripts/copy-storage.mjs /work/storage-objects.tsv
//
// storage-objects.tsv: bucket<TAB>name<TAB>mimetype<TAB>size — выгружается
// командой из runbook. Отчёт: /work/storage-copy-report.tsv
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const OLD = (process.env.OLD_SUPABASE_URL ?? "").replace(/\/$/, "");
const NEW = (process.env.NEW_SUPABASE_URL ?? "").replace(/\/$/, "");
const SERVICE = process.env.NEW_SERVICE_ROLE_KEY ?? "";
const APIKEY = process.env.NEW_SECRET_KEY || SERVICE;
const CONCURRENCY = Number(process.env.CONCURRENCY) || 4;
// Закрытый bucket: временная функция старого проекта выдаёт подписанные ссылки
// (supabase/functions/migration-storage-export). Без неё — публичные ссылки.
const EXPORT_URL = process.env.OLD_EXPORT_URL ?? "";
const EXPORT_TOKEN = process.env.OLD_EXPORT_TOKEN ?? "";
// Локальная выгрузка файлов (путь внутри = ключ объекта). Если файла там нет,
// скрипт берёт его из старого проекта.
const LOCAL_DIR = process.env.OLD_LOCAL_DIR ?? "";
const listFile = process.argv[2];

if ((!OLD && !LOCAL_DIR) || !NEW || !SERVICE || !listFile) {
  console.error("Нужны OLD_SUPABASE_URL или OLD_LOCAL_DIR, NEW_SUPABASE_URL, NEW_SERVICE_ROLE_KEY и путь к списку файлов");
  process.exit(2);
}

const enc = (name) => name.split("/").map(encodeURIComponent).join("/");
const auth = { authorization: `Bearer ${SERVICE}`, apikey: APIKEY };
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

const rows = readFileSync(listFile, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => {
    const [bucket, name, mimetype, size] = l.split("\t");
    return { bucket, name, mimetype: mimetype || "application/octet-stream", size: Number(size) };
  });

async function existingSize(bucket, name) {
  const r = await fetch(`${NEW}/storage/v1/object/${bucket}/${enc(name)}`, { headers: auth });
  if (!r.ok) return -1;
  return (await r.arrayBuffer()).byteLength;
}

async function copyOne(o) {
  const have = await existingSize(o.bucket, o.name);
  if (have >= 0 && (o.size < 0 || have === o.size)) return { ...o, status: "skip", sha256: "" };

  if (LOCAL_DIR) {
    const local = join(LOCAL_DIR, o.name);
    if (!o.name.includes("..") && existsSync(local)) return upload(o, readFileSync(local), "local");
    if (!OLD) return { ...o, status: "missing-local", sha256: "" };
  }
  let srcUrl = `${OLD}/storage/v1/object/public/${o.bucket}/${enc(o.name)}`;
  if (EXPORT_URL) {
    const sr = await fetch(EXPORT_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-export-token": EXPORT_TOKEN },
      body: JSON.stringify({ bucket: o.bucket, paths: [o.name] }),
    });
    if (!sr.ok) return { ...o, status: `sign-${sr.status}`, sha256: "" };
    const signed = (await sr.json())?.urls?.[o.name];
    if (!signed) return { ...o, status: "sign-missing", sha256: "" };
    srcUrl = signed;
  }
  const src = await fetch(srcUrl);
  if (!src.ok) return { ...o, status: `download-${src.status}`, sha256: "" };
  return upload(o, Buffer.from(await src.arrayBuffer()), "copied");
}

async function upload(o, buf, okStatus) {
  if (o.size >= 0 && buf.byteLength !== o.size) {
    return { ...o, status: `size-mismatch-${buf.byteLength}`, sha256: sha(buf) };
  }

  const up = await fetch(`${NEW}/storage/v1/object/${o.bucket}/${enc(o.name)}`, {
    method: "POST",
    headers: { ...auth, "content-type": o.mimetype, "x-upsert": "true" },
    body: buf,
  });
  if (!up.ok) return { ...o, status: `upload-${up.status}`, sha256: sha(buf) };

  // Проверка: скачиваем обратно и сравниваем хэш
  const back = await fetch(`${NEW}/storage/v1/object/${o.bucket}/${enc(o.name)}`, { headers: auth });
  const backBuf = back.ok ? Buffer.from(await back.arrayBuffer()) : Buffer.alloc(0);
  const ok = back.ok && sha(backBuf) === sha(buf);
  return { ...o, status: ok ? okStatus : "verify-failed", sha256: sha(buf) };
}

const results = [];
let next = 0;
async function worker() {
  while (next < rows.length) {
    const o = rows[next++];
    try {
      results.push(await copyOne(o));
    } catch (e) {
      results.push({ ...o, status: `error-${String(e?.message ?? e).slice(0, 60)}`, sha256: "" });
    }
    if (results.length % 50 === 0) console.log(`${results.length}/${rows.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const report = join(dirname(listFile), "storage-copy-report.tsv");
writeFileSync(
  report,
  ["bucket\tname\tsize\tstatus\tsha256", ...results.map((r) => `${r.bucket}\t${r.name}\t${r.size}\t${r.status}\t${r.sha256}`)].join("\n") + "\n",
);
const by = results.reduce((m, r) => ((m[r.status.split("-")[0]] = (m[r.status.split("-")[0]] ?? 0) + 1), m), {});
console.log("Итог:", JSON.stringify(by), "отчёт:", report);
const bad = results.filter((r) => !["copied", "skip", "local"].includes(r.status));
if (bad.length) {
  console.log(`Проблемных файлов: ${bad.length}. Их нужно перенести вручную (Lovable → More → Storage).`);
  process.exit(1);
}
