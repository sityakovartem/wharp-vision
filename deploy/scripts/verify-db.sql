-- Контрольные цифры базы для сверки «старая (Lovable) ↔ новая».
-- Ничего не изменяет. Пароли, токены и хэши не выводит.
\pset pager off
\echo '== Строк в каждой таблице public =='
SELECT format('%-28s %s', c.relname,
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', c.relname), false, true, '')))[1]::text) AS "table  rows"
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r','p')
ORDER BY c.relname;

\echo '== Пользователи =='
SELECT count(*) AS auth_users, count(*) FILTER (WHERE email_confirmed_at IS NOT NULL) AS confirmed FROM auth.users;
SELECT count(*) AS auth_identities FROM auth.identities;

\echo '== Обращения по сервисам и статусам =='
SELECT service, status, count(*) AS tickets, min(created_at)::date AS first, max(created_at) AS last
FROM public.support_tickets GROUP BY 1, 2 ORDER BY 1, 2;

\echo '== Сообщения =='
SELECT count(*) AS messages, min(created_at)::date AS first, max(created_at) AS last,
       count(*) FILTER (WHERE jsonb_typeof(attachments) = 'array' AND jsonb_array_length(attachments) > 0) AS with_attachments
FROM public.support_messages;

\echo '== Роли операторов =='
SELECT role::text, count(*) FROM public.user_roles GROUP BY 1 ORDER BY 1;

\echo '== Конфигурации внешних БД (без DSN) =='
SELECT service, enabled, (dsn IS NOT NULL AND dsn <> '') AS has_dsn FROM public.service_db_configs ORDER BY 1;

\echo '== Боты (без токенов) =='
SELECT bot, (token IS NOT NULL AND token <> '') AS has_token FROM public.bot_configs ORDER BY 1;

\echo '== Storage =='
SELECT b.id AS bucket, b.public, count(o.id) AS objects, coalesce(sum((o.metadata->>'size')::bigint), 0) AS bytes
FROM storage.buckets b LEFT JOIN storage.objects o ON o.bucket_id = b.id GROUP BY 1, 2 ORDER BY 1;

\echo '== Объекты схемы public =='
SELECT 'functions' AS kind, count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'
UNION ALL SELECT 'triggers', count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND NOT t.tgisinternal
UNION ALL SELECT 'indexes', count(*) FROM pg_indexes WHERE schemaname = 'public'
UNION ALL SELECT 'constraints', count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public'
UNION ALL SELECT 'policies_public', count(*) FROM pg_policies WHERE schemaname = 'public'
UNION ALL SELECT 'policies_storage', count(*) FROM pg_policies WHERE schemaname = 'storage'
UNION ALL SELECT 'sequences', count(*) FROM pg_sequences WHERE schemaname = 'public';

\echo '== Права anon/authenticated на таблицы public =='
SELECT grantee, count(*) AS grants FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role') GROUP BY 1 ORDER BY 1;

\echo '== Realtime =='
SELECT tablename FROM pg_publication_tables WHERE pubname = 'supabase_realtime' ORDER BY 1;

\echo '== Расписания pg_cron (если расширение есть) =='
SELECT CASE WHEN to_regclass('cron.job') IS NULL THEN 'pg_cron не установлен' ELSE 'есть таблица cron.job — проверьте: select jobid, schedule, command, active from cron.job' END AS cron;

\echo '== RLS включён на таблицах public (должно совпадать с эталоном) =='
SELECT c.relname, c.relrowsecurity AS rls, c.relforcerowsecurity AS force_rls
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r' ORDER BY 1;
