# Prototipo del portal de Orpheus Studio — versión 8 dic 2026

Esta carpeta es el prototipo en HTML del sitio público, el portal de clientes, el panel del equipo y las plantillas de documentos. Es la referencia para pasarlo a la app de Nuxt. **No forma parte del build**: está fuera de `app/` y de `public/`, así que no cambia el sitio desplegado.

Corresponde a la versión `1797889994-e1e4` (21 dic 2026) del artefacto «Orpheus Studio Portafolio (Copy)» en claude.ai.

## Qué hay

| Archivo | Qué es |
| --- | --- |
| `index.html` | Sitio público: portafolio, equipo, producción y Client Brief con agenda |
| `planes.html` | Planes y contratación |
| `portal.html` | Portal del cliente y panel del equipo (Ana, Daniel, Renzu Media, Ventas) |
| `docs/*.html` | 16 plantillas de documentos (comercial, marca, contenido, diseño, automatización, resultados, gestión, OIA) |
| `js/tarifas.js` | Catálogo de precios que comparten las páginas |
| `img/`, `video/` | Imágenes y videos de los casos, del equipo y de producción |

Para verlo en local: `python3 -m http.server` dentro de esta carpeta y abrir `http://localhost:8000/portal.html`. En la barra de demo se cambia de perfil (clientes y equipo).

## Conexión con Make

Todo el portal usa **un solo webhook**: `https://hook.us2.make.com/ttwt6o6pcrv75j9w1frbp6n8crqmxwn8`, del escenario «Portal Orpheus → Central (grabación, brief, documentos, avisos)» en la cuenta de Make de admin@orpheustudio.com (equipo 3603714). El plan gratuito de Make solo permite 2 escenarios activos, por eso un router separa los envíos por `evento`:

| `evento` | Lo manda | Qué hace Make |
| --- | --- | --- |
| `rodaje_agendado` | Portal · producción | Crea la grabación o entrega en el calendario de Orpheus e invita al cliente y a Renzu Media |
| `cita_agendada` | `index.html` · Client Brief | Crea la junta con Meet e invita al cliente, a Ana y a Daniel |
| `documento.subir` | Las 16 plantillas («Subir al portal») | Guarda el último estado de cada documento por cliente en el almacén «Portal Orpheus · Documentos» |
| cualquier otro (`cobranza.*`, `cambio.*`, `invitacion.enviada`, `plan.contratado`…) | Portal y `planes.html` | Por ahora solo responde; falta conectar Gmail para mandar el correo al cliente |

Dentro de claude.ai las páginas no pueden conectarse a Make (bloqueo del navegador); los envíos funcionan cuando se sirven desde el dominio de Orpheus.

## Pendientes

- Conectar Gmail de admin@orpheustudio.com en Make y agregar el envío de correos a la ruta de avisos.
- `PROD_CAL.RENZU_CORREO` en `portal.html`: falta el correo de Renzu Media.
- `API_URL` vacío en las plantillas: hoy guardan en el navegador; al pasarlo a Nuxt deben guardar en Supabase.
- `app/config/tarifas.ts` todavía no tiene SRV-08 (OIA) ni el precio nuevo de MEM-03 que sí están en `js/tarifas.js`.
