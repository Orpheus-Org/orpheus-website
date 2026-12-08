/* Catálogo de precios de Orpheus Studio: una sola fuente para planes.html y la sección Planes de index.html. */
const TARIFAS = {
  version:"Precios 2026.1 · MXN antes de IVA",
  servicios:[
    {cod:"SRV-01", nombre:"Diagnóstico estratégico", incluye:"Diagnóstico ejecutivo, mapa de oportunidades y hoja de ruta", min:7500, max:9500, linea:1},
    {cod:"SRV-02", nombre:"Estrategia de marca y posicionamiento", incluye:"Audiencia, propuesta de valor, posicionamiento, mensajes clave e identidad visual", min:26000, max:35000, linea:6},
    {cod:"SRV-03", nombre:"Estrategia y producción de contenido", incluye:"Estrategia, calendario, guiones y piezas según alcance", min:12000, max:15000, linea:2},
    {cod:"SRV-04", nombre:"CRM y seguimiento comercial", incluye:"Pipeline, configuración, automatizaciones, pruebas y documentación", min:25000, max:32000, linea:4},
    {cod:"SRV-05", nombre:"Automatización e integración", incluye:"Diseño del flujo, integración, pruebas y documentación", min:15000, max:25000, linea:4},
    {cod:"SRV-06", nombre:"Growth strategy", incluye:"Auditoría de canales, estrategia, experimentos y monetización", min:9000, max:12000, linea:1},
    {cod:"SRV-07", nombre:"Agentes de IA y asistentes conversacionales", incluye:"Diseño, configuración, fuentes autorizadas, pruebas y documentación", min:25000, max:45000, linea:3},
    {cod:"SRV-08", nombre:"Operational Intelligence Assessment (OIA)", incluye:"Levantamiento de procesos, diagramas BPMN AS-IS y TO-BE, KPIs operativos, oportunidades priorizadas y roadmap", min:6500, max:10500, linea:1, obligatorio:true,
      modalidades:[{cod:"SRV-08-R", nombre:"OIA remoto", precio:6500, nota:""},{cod:"SRV-08-P", nombre:"OIA presencial", precio:10500, nota:"Incluye 2 visitas dentro de Querétaro o 1 visita fuera de Querétaro. Fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a costo."}]}
  ],
  notaOIA:"El OIA es obligatorio antes de contratar CRM (SRV-04), automatización (SRV-05) o agentes de IA (SRV-07); en la membresía Commercial Growth, CRM & Automation (MEM-03) ya va incluido. Con él levantamos tus procesos y definimos qué conviene hacer primero.",
  notaServicios:"Estos precios presuponen un alcance acotado y una ejecución controlada. Si se requiere más de una integración, una migración compleja, múltiples canales o producción intensiva, se sube de rango o se cotiza por fases.",
  membresias:[
    {cod:"MEM-01", nombre:"Strategy & Growth Direction", precio:9500, resumen:"Sesión estratégica, prioridades, iniciativas, indicadores y reporte", linea:1,
      incluye:["1 sesión mensual de estrategia de hasta 90 minutos.","Revisión de prioridades del negocio.","Definición de hasta 3 iniciativas prioritarias.","Plan mensual de acciones.","Revisión de indicadores disponibles.","Reporte ejecutivo mensual.","Hasta 2 rondas de ajustes por documento."],
      no:["Ejecución diaria de marketing.","Producción continua de contenido.","Desarrollo tecnológico o implementación de proyectos.","Gestión de campañas publicitarias.","Reuniones extraordinarias.","Consultoría adicional fuera del alcance mensual."]},
    {cod:"MEM-02", nombre:"Marketing, Content & Positioning", precio:12000, resumen:"Planificación, calendario, piezas gráficas, guiones y reporte", linea:2,
      incluye:["1 sesión mensual de planeación de hasta 60 minutos.","Calendario de contenido mensual.","9 publicaciones mensuales: gráficas, fotográficas o de video, según la selección del cliente.","Hasta 4 guiones para reels, cuando sean necesarios.","Planeación de contenido orgánico.","Reporte mensual de resultados, cuando existan métricas disponibles.","Hasta 2 rondas de ajustes por lote de contenido.","Entrega de materiales listos para publicar."],
      no:["Producción audiovisual ni grabación.","Equipo de producción.","Fotografía profesional.","Modelos, talento, locaciones, traslados y utilería.","Pauta publicitaria.","Community management ni respuesta a mensajes.","Publicación y administración de redes sociales.","Dirección creativa, salvo contratación adicional.","Publicaciones adicionales a las 9 incluidas."]},
    {cod:"MEM-03", nombre:"Commercial Growth, CRM & Automation", precio:12500, resumen:"OIA presencial incluido, revisión comercial, embudo, indicadores, ajustes menores de automatización y reporte", linea:4,
      incluye:["OIA presencial (Operational Intelligence Assessment) incluido al iniciar la membresía: 2 visitas dentro de Querétaro o 1 visita fuera de Querétaro; fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a costo.","1 sesión mensual de revisión comercial de hasta 60 minutos.","Monitoreo de los sistemas existentes.","Revisión del funcionamiento de automatizaciones y CRM.","Revisión de indicadores comerciales disponibles.","Hasta 2 ajustes menores mensuales.","Reporte mensual de incidencias y recomendaciones."],
      no:["Nuevas automatizaciones.","Nuevas integraciones.","Migraciones de CRM.","Implementación de un CRM nuevo: se contrata aparte como SRV-04.","Rediseño de procesos comerciales.","Desarrollo de nuevos agentes de IA.","Nuevas funcionalidades o desarrollos personalizados.","Licencias y herramientas externas.","Consumos de IA que excedan el límite acordado."],
      nota:"Un ajuste menor es la corrección de problemas técnicos de código, errores en aplicaciones, fallas en automatizaciones, problemas de configuración o funcionamiento del CRM y correcciones técnicas en sistemas existentes."}
  ],
  notaMembresias:"Las membresías tienen un alcance mensual definido. No equivalen a disponibilidad ilimitada ni incluyen la implementación de proyectos nuevos.",
  condiciones:[
    ["Herramientas", "Se contempla el ecosistema que ya utiliza Orpheus Studio: Make, Claude, ChatGPT, HubSpot e Higgsfield."],
    ["Consumo de IA", "Límite de 100 créditos o tokens según la unidad propia de la plataforma utilizada. El excedente se cotiza aparte."],
    ["Herramientas externas", "WhatsApp API, Twilio y otros CRM o herramientas de uso interno se cotizan por separado."],
    ["Producción externa", "Fotografía, video, grabación, talento, locaciones y servicios de proveedores no están incluidos."],
    ["Cambios de alcance", "Cualquier trabajo adicional a los entregables contratados se cotiza por separado."],
    ["Juntas de cambios", "$2,500 MXN por una hora de asesoría con el integrante asignado al proyecto."],
    ["OIA obligatorio", "Antes de SRV-04, SRV-05 y SRV-07 se realiza el OIA (en la membresía MEM-03 ya va incluido): remoto $6,500 MXN o presencial $10,500 MXN (2 visitas dentro de Querétaro o 1 fuera; fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a costo)."]
  ]
};
