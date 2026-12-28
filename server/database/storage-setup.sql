-- Supabase Storage setup for the `client-files` bucket (phase 2: client
-- workspace documents — see server/database/schema.ts's `documents` table).
--
-- NOT a Drizzle migration: `schemaFilter: ['public']` in drizzle.config.ts
-- keeps Drizzle out of `storage.*` entirely, and these policies depend on
-- `auth.uid()`, which only exists inside a real Postgres session, not
-- drizzle-kit's migration runner. Apply once per Supabase project — the
-- local test stack AND the real project — via the Supabase SQL editor or
-- `psql`, and again whenever this file changes. Safe to re-run (bucket insert
-- is idempotent, the function is replaced, policies are dropped and recreated).
-- `tests/data-access.test.ts` checks the result.

insert into storage.buckets (id, name, public)
values ('client-files', 'client-files', false)
on conflict (id) do nothing;

-- Path convention (see server/api/documents/*): the leading folder segments
-- are the owning cliente's id and the upload direction —
-- `{clienteId}/{direction}/{category}/{timestamp}-{fileName}`.
--
-- Who may do what, for a signed-in user:
--   equipo   read, upload, replace and delete any object in the bucket.
--   cliente  read an object under its own `{clienteId}/` folder only if a
--            `documents` row shares it (`visible_to_client`), so knowing or
--            guessing the path of a team-only file is not enough;
--            upload only under `{clienteId}/client_upload/`;
--            never replace or delete.
--
-- The check lives in a SECURITY DEFINER function because `public.profiles`
-- and `public.documents` have row-level security on with no policies (see
-- schema.ts): a policy that queried them as the calling user would see no
-- rows. `private` is not an API-exposed schema, so the function cannot be
-- called through PostgREST.

create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.client_file_access(object_name text, action text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and (
        p.role = 'equipo'
        or (
          p.cliente_id::text = (storage.foldername(object_name))[1]
          and case action
            when 'read' then
              exists (
                select 1 from public.documents d
                where d.bucket_path = object_name
                  and d.cliente_id = p.cliente_id
                  and d.visible_to_client
              )
              and not exists (
                select 1 from public.documents d
                where d.bucket_path = object_name and not d.visible_to_client
              )
            when 'upload' then (storage.foldername(object_name))[2] = 'client_upload'
            else false
          end
        )
      )
  )
$$;

revoke all on function private.client_file_access(text, text) from public;
grant execute on function private.client_file_access(text, text) to authenticated;

drop policy if exists "client_files_select" on storage.objects;
create policy "client_files_select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'client-files' and private.client_file_access(name, 'read'));

drop policy if exists "client_files_insert" on storage.objects;
create policy "client_files_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'client-files' and private.client_file_access(name, 'upload'));

drop policy if exists "client_files_update" on storage.objects;
create policy "client_files_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'client-files' and private.client_file_access(name, 'replace'));

drop policy if exists "client_files_delete" on storage.objects;
create policy "client_files_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'client-files' and private.client_file_access(name, 'delete'));
