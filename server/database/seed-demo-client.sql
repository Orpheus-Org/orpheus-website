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

-- Reportes, Soporte and the automation modules for the demo client (portal
-- plan, PR 3): the example data from the design reference, so the preview
-- shows every section filled. Fixed ids keep the script safe to re-run.

update clientes
set modulos = array['flujos', 'pruebas', 'documentacion']
where id = '00000000-0000-0000-0000-000000000001' and modulos = '{}';

insert into client_kpis (id, cliente_id, nombre, valor, delta, serie, orden)
values
  ('00000000-0000-0000-0003-000000000001', '00000000-0000-0000-0000-000000000001', 'Tiempo de respuesta', '2 min', 'antes 3 h', '[180,170,120,60,20,8,4,2]', 1),
  ('00000000-0000-0000-0003-000000000002', '00000000-0000-0000-0000-000000000001', 'Conversaciones atendidas', '412', 'en pruebas', '[0,20,60,120,190,260,340,412]', 2),
  ('00000000-0000-0000-0003-000000000003', '00000000-0000-0000-0000-000000000001', 'Leads pasados a ventas', '38', '+38', '[0,2,5,9,15,22,30,38]', 3),
  ('00000000-0000-0000-0003-000000000004', '00000000-0000-0000-0000-000000000001', 'Pruebas aprobadas', '9/12', '75%', '[1,2,3,4,5,7,8,9]', 4)
on conflict (id) do nothing;

insert into client_weekly_series (cliente_id, titulo, unidad, datos)
values (
  '00000000-0000-0000-0000-000000000001',
  'Conversaciones atendidas por semana',
  'conversaciones',
  '[{"etiqueta":"S1","valor":20},{"etiqueta":"S2","valor":40},{"etiqueta":"S3","valor":60},{"etiqueta":"S4","valor":70},{"etiqueta":"S5","valor":70},{"etiqueta":"S6","valor":70},{"etiqueta":"S7","valor":80},{"etiqueta":"S8","valor":72}]'
)
on conflict (cliente_id) do nothing;

insert into client_recommendations (id, cliente_id, body, created_at)
values
  ('00000000-0000-0000-0003-000000000011', '00000000-0000-0000-0000-000000000001', 'Agregar un flujo de seguimiento a los 3 días para cotizaciones sin respuesta.', '2026-11-02T16:00:00Z'),
  ('00000000-0000-0000-0003-000000000012', '00000000-0000-0000-0000-000000000001', 'Usar el historial de compras para recordar recompras mensuales.', '2026-11-02T16:01:00Z')
on conflict (id) do nothing;

insert into support_messages (id, cliente_id, author, kind, body, created_at)
values
  ('00000000-0000-0000-0003-000000000021', '00000000-0000-0000-0000-000000000001', 'cliente', 'duda', '¿El chatbot puede contestar fuera de horario?', '2026-11-03T17:10:00Z'),
  ('00000000-0000-0000-0003-000000000022', '00000000-0000-0000-0000-000000000001', 'equipo', null, 'Sí. Fuera de horario toma el pedido y avisa que ventas confirma al día siguiente.', '2026-11-03T18:02:00Z')
on conflict (id) do nothing;

insert into module_items (id, cliente_id, modulo, title, estado, payload, orden)
values
  ('00000000-0000-0000-0003-000000000031', '00000000-0000-0000-0000-000000000001', 'flujos', 'Clientes frecuentes', 'activo', '{"ejec":"318 esta semana","pasos":["Mensaje entrante","Busca cliente en ERP","Historial de compras","Recomienda productos","Pasa a ventas"]}', 1),
  ('00000000-0000-0000-0003-000000000032', '00000000-0000-0000-0000-000000000001', 'flujos', 'Leads nuevos', 'prueba', '{"ejec":"94 esta semana","pasos":["Mensaje entrante","Califica interés","Envía catálogo","Agenda llamada"]}', 2),
  ('00000000-0000-0000-0003-000000000033', '00000000-0000-0000-0000-000000000001', 'flujos', 'Orden de compra', 'borrador', '{"ejec":"","pasos":["Pedido confirmado","Genera orden en ERP","Avisa a almacén"]}', 3),
  ('00000000-0000-0000-0003-000000000041', '00000000-0000-0000-0000-000000000001', 'pruebas', 'Cliente frecuente pide reorden', 'pasa', '{"flujo":"Clientes frecuentes"}', 1),
  ('00000000-0000-0000-0003-000000000042', '00000000-0000-0000-0000-000000000001', 'pruebas', 'Producto sin inventario', 'pasa', '{"flujo":"Clientes frecuentes"}', 2),
  ('00000000-0000-0000-0003-000000000043', '00000000-0000-0000-0000-000000000001', 'pruebas', 'Lead pregunta precio por mayoreo', 'falla', '{"flujo":"Leads nuevos"}', 3),
  ('00000000-0000-0000-0003-000000000044', '00000000-0000-0000-0000-000000000001', 'pruebas', 'Mensaje fuera de horario', 'pasa', '{"flujo":"Leads nuevos"}', 4),
  ('00000000-0000-0000-0003-000000000045', '00000000-0000-0000-0000-000000000001', 'pruebas', 'Pedido con 3 productos', 'pendiente', '{"flujo":"Orden de compra"}', 5),
  ('00000000-0000-0000-0003-000000000051', '00000000-0000-0000-0000-000000000001', 'documentacion', 'Credenciales y accesos', null, '{"desc":"Se entregan por un canal seguro, nunca dentro del portal."}', 1)
on conflict (id) do nothing;
