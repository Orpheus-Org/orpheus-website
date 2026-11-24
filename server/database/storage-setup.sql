-- Supabase Storage setup for the `client-files` bucket (phase 2: client
-- workspace documents — see server/database/schema.ts's `documents` table).
--
-- NOT a Drizzle migration: `schemaFilter: ['public']` in drizzle.config.ts
-- keeps Drizzle out of `storage.*` entirely, and these policies depend on
-- `auth.uid()`, which only exists inside a real Postgres session, not
-- drizzle-kit's migration runner. Apply once per Supabase project — the
-- local test stack AND the real project — via the Supabase SQL editor or
-- `psql`. Safe to re-run (bucket insert is idempotent, policies are dropped
-- and recreated).

insert into storage.buckets (id, name, public)
values ('client-files', 'client-files', false)
on conflict (id) do nothing;

-- Path convention (see server/api/documents/*): the leading folder segment
-- is always the owning cliente's id —
-- `{clienteId}/{direction}/{category}/{documentId}-{fileName}`.
-- A `cliente` profile may only touch objects under their own clienteId
-- folder; an `equipo` profile may touch any object in the bucket.

drop policy if exists "client_files_select" on storage.objects;
create policy "client_files_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'client-files'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (p.role = 'equipo' or p.cliente_id::text = (storage.foldername(name))[1])
    )
  );

drop policy if exists "client_files_insert" on storage.objects;
create policy "client_files_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'client-files'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (p.role = 'equipo' or p.cliente_id::text = (storage.foldername(name))[1])
    )
  );

drop policy if exists "client_files_update" on storage.objects;
create policy "client_files_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'client-files'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (p.role = 'equipo' or p.cliente_id::text = (storage.foldername(name))[1])
    )
  );

drop policy if exists "client_files_delete" on storage.objects;
create policy "client_files_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'client-files'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and (p.role = 'equipo' or p.cliente_id::text = (storage.foldername(name))[1])
    )
  );
