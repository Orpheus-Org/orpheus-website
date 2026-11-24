-- Permanent demo `clientes` row (phase 3: admin panel + preview mode — see
-- app/config/demoClient.ts's DEMO_CLIENTE_ID). This is DATA, not schema, so
-- it's a plain SQL script rather than a Drizzle migration, same reasoning as
-- storage-setup.sql. Apply once per Supabase project — the local test stack
-- AND the real project — via `psql` or the Supabase SQL editor. Safe to
-- re-run (idempotent on the fixed id).
--
-- No Supabase Auth user needed for this client: admins preview it under
-- their own `equipo` session, the same way they'd preview any real client.

insert into clientes (id, empresa, contacto, correo, iniciales, tipo, linea)
values (
  '00000000-0000-0000-0000-000000000001',
  'Cliente Demo (Preview)',
  'Contacto Demo',
  'demo-preview@orpheus.studio',
  'CD',
  'demo',
  1
)
on conflict (id) do nothing;
