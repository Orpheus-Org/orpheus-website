/**
 * Términos y condiciones de contratación (TyC 2026.11) — shown on /planes and
 * accepted in its checkout. Text copied verbatim from the approved portfolio
 * artifact's planes.html; change it only with the team's approval and bump
 * `TERMINOS_VERSION` when it does change.
 */
export const TERMINOS_VERSION = 'TyC 2026.11'

export interface Clausula {
  titulo: string
  bloques: Array<{ p: string } | { ul: string[] }>
}

export const TERMINOS: Clausula[] = [
  {
    titulo: '1. Condiciones de pago',
    bloques: [
      {
        p: 'El pago deberá realizarse por el importe y en la fecha límite indicados en este documento. La prestación del servicio estará sujeta a las condiciones de contratación y al calendario acordado con el cliente.',
      },
    ],
  },
  {
    titulo: '2. Alcance del servicio',
    bloques: [
      {
        p: 'El pago corresponde exclusivamente a los servicios, entregables y conceptos especificados en la propuesta comercial y/o Statement of Work (SOW) aceptado por el cliente. Cualquier actividad, modificación o entregable que no esté contemplado en el alcance original podrá cotizarse por separado.',
      },
    ],
  },
  {
    titulo: '3. Servicios y costos adicionales',
    bloques: [
      {
        p: 'Los costos de licencias, plataformas externas, consumo de herramientas de inteligencia artificial, API, proveedores, producción, traslados y otros recursos de terceros no se consideran incluidos, salvo que se indiquen expresamente en la cotización.',
      },
    ],
  },
  {
    titulo: '4. Modificaciones y solicitudes adicionales',
    bloques: [
      {
        p: 'Los cambios solicitados por el cliente después de la aprobación de un entregable o de una etapa del proyecto podrán generar cargos adicionales. Estos deberán documentarse y aprobarse mediante una solicitud de cambio (Change Request) o una cotización adicional antes de su ejecución.',
      },
    ],
  },
  {
    titulo: '5. Membresías y servicios recurrentes',
    bloques: [
      {
        p: 'Las membresías se cobran conforme al periodo y frecuencia acordados. Los servicios correspondientes a cada periodo se rigen por el alcance contratado. Las actividades adicionales o fuera de alcance se cotizarán por separado.',
      },
      {
        p: 'En caso de que el cliente decida terminar una membresía, deberá solicitarlo mediante un Change Request, especificando el motivo de la cancelación. Esta solicitud permitirá documentar formalmente la decisión y coordinar el proceso de cierre del servicio.',
      },
    ],
  },
  {
    titulo: '6. Retrasos en los pagos, suspensión de actividades y cancelación por falta de pago',
    bloques: [
      {
        p: 'En caso de que el pago presente un atraso superior a un mes, Orpheus Studio seguirá el siguiente procedimiento:',
      },
      {
        ul: [
          'Primer aviso: notificación y suspensión de actividades. Se enviará un correo electrónico notificando el retraso del pago y solicitando la regularización del saldo pendiente. A partir del envío de este primer aviso, se suspenderán temporalmente todas las actividades, trabajos, desarrollos, entregas y servicios relacionados con la cuenta del cliente, hasta que se regularice el pago o se formalice la cancelación.',
          'Segundo aviso: cancelación del servicio. Si el pago continúa pendiente, tres semanas después del primer aviso se enviará un documento formal de cancelación del servicio por falta de pago. A partir de esta notificación, se dará por terminada la prestación del servicio y se iniciará el proceso de Client Offboarding.',
        ],
      },
      {
        p: 'Durante el Client Offboarding, Orpheus Studio entregará al cliente la información correspondiente para dar continuidad a su servicio por cuenta propia. Esto incluirá, según corresponda:',
      },
      {
        ul: [
          'Resumen de los avances y trabajos realizados.',
          'Estado de los proyectos, procesos y entregables.',
          'Contraseñas y accesos que correspondan al cliente.',
          'Documentación técnica y operativa disponible.',
          'Cualquier otra información necesaria para facilitar la continuidad del servicio.',
        ],
      },
      {
        p: 'La entrega de contraseñas y accesos se realizará mediante un mecanismo seguro.',
      },
      {
        p: 'La suspensión temporal de actividades no elimina los saldos pendientes ni las obligaciones de pago generadas hasta la fecha de suspensión.',
      },
    ],
  },
  {
    titulo: '7. Client Offboarding y acceso al portal',
    bloques: [
      {
        p: 'Una vez formalizada la cancelación, Orpheus Studio realizará la entrega de la documentación e información correspondiente al proceso de Client Offboarding.',
      },
      {
        p: 'El acceso del cliente al portal de Orpheus Studio permanecerá habilitado durante un mes posterior a la fecha de cancelación del servicio. Una vez transcurrido ese periodo, el acceso será deshabilitado.',
      },
    ],
  },
  {
    titulo: '8. Comunicaciones y notificaciones',
    bloques: [
      {
        p: 'Todos los avisos de pago, documentos de cancelación, solicitudes de cambio, entregables y documentos relacionados con la prestación o terminación del servicio serán enviados al correo electrónico proporcionado por el cliente al momento de la contratación.',
      },
      {
        p: 'El cliente será responsable de mantener actualizada su dirección de correo electrónico y revisar las comunicaciones enviadas a ella.',
      },
    ],
  },
  {
    titulo: '9. Recuperación de cuenta y recontratación',
    bloques: [
      {
        p: 'En caso de que el cliente desee retomar el servicio después de una cancelación, deberá ponerse en contacto con el ejecutivo de ventas con quien realizó la contratación o iniciar nuevamente el proceso de contacto comercial de Orpheus Studio.',
      },
      {
        p: 'Si el acceso al portal se encuentra inhabilitado, será necesario realizar el procedimiento de recuperación de cuenta correspondiente, sujeto a la validación de identidad y disponibilidad de la información.',
      },
      {
        p: 'La reactivación no será automática. El cliente deberá acordar con Orpheus Studio las condiciones para contratar un nuevo servicio o renovar la relación comercial, según corresponda.',
      },
    ],
  },
  {
    titulo: '10. Aprobaciones y entregables',
    bloques: [
      {
        p: 'El cliente es responsable de proporcionar oportunamente la información, materiales, accesos y aprobaciones necesarios para la ejecución del servicio. Los retrasos en estos elementos pueden modificar las fechas de entrega acordadas.',
      },
    ],
  },
  {
    titulo: '11. Impuestos y comprobantes fiscales',
    bloques: [
      {
        p: 'Los importes indicados deberán especificar si incluyen o no IVA. Cuando corresponda, el IVA se desglosará conforme a la legislación fiscal aplicable. La emisión del CFDI estará sujeta a los datos fiscales proporcionados por el cliente.',
      },
    ],
  },
  {
    titulo: '12. Vigencia y aceptación',
    bloques: [
      {
        p: 'La aceptación de este documento confirma la conformidad del cliente con el concepto, importe y condiciones de pago aquí indicados, sin sustituir la propuesta comercial ni el SOW que regulan el alcance del servicio.',
      },
    ],
  },
]
