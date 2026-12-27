/**
 * The rows the signed-in tests run against. Data only: `support/seed.ts` writes them to
 * the test stack and the tests read the same constants back to know what to look for.
 *
 * Every id starts with `e2e0…` and every visible text with "E2E", so a row left behind
 * in a database is recognisable at a glance. Nothing here is a secret: passwords are
 * generated when the suite starts and never written anywhere.
 */

const id = (n: number) => `e2e00000-0000-4000-8000-${String(n).padStart(12, '0')}`

/** The client whose portal the `cliente` project signs in to and the team previews. */
export const E2E_CLIENTE = {
  id: id(1),
  empresa: 'E2E Panadería Aurora',
  contacto: 'Ana Prueba',
  correo: 'e2e-cliente@example.com',
  iniciales: 'EA',
  tipo: 'e2e',
  linea: 1,
} as const

/** A second client that only exists so its contact can sign out without ending the session above. */
export const E2E_CLIENTE_SALIDA = {
  id: id(2),
  empresa: 'E2E Taller Salida',
  contacto: 'Saúl Prueba',
  correo: 'e2e-salida-cliente@example.com',
  iniciales: 'ES',
  tipo: 'e2e',
  linea: 2,
} as const

export type AccountKey = 'cliente' | 'equipo' | 'salidaCliente' | 'salidaEquipo'

export interface AccountFixture {
  email: string
  role: 'cliente' | 'equipo'
  /** `clientes.id` for a client contact. */
  clienteId?: string
  /** `team_members` row for a team account. */
  team?: { corto: string; rol: string; color: string }
}

/**
 * `cliente` and `equipo` are signed in once and shared by every test of their project.
 * The two `salida*` accounts are only ever used by the sign-out tests: Supabase's
 * sign-out revokes every session of the user, so it cannot run on a shared account.
 */
export const E2E_ACCOUNTS: Record<AccountKey, AccountFixture> = {
  cliente: { email: E2E_CLIENTE.correo, role: 'cliente', clienteId: E2E_CLIENTE.id },
  equipo: {
    email: 'e2e-equipo@example.com',
    role: 'equipo',
    team: { corto: 'E2E', rol: 'Pruebas', color: '#2F6FED' },
  },
  salidaCliente: {
    email: E2E_CLIENTE_SALIDA.correo,
    role: 'cliente',
    clienteId: E2E_CLIENTE_SALIDA.id,
  },
  salidaEquipo: {
    email: 'e2e-salida-equipo@example.com',
    role: 'equipo',
    team: { corto: 'E2S', rol: 'Pruebas', color: '#7A5AF8' },
  },
}

/** Content of `E2E_CLIENTE`'s portal, reset to exactly this before every run. */
export const E2E_CONTENT = {
  tasks: {
    /** Open and owned by the client: shows "marcar hecho". */
    clientePendiente: { id: id(101), title: 'E2E · Enviar logotipo en vectores' },
    clienteHecha: { id: id(102), title: 'E2E · Confirmar fechas de rodaje' },
    /** Owned by the team and assigned to the `equipo` account, due this week. */
    equipo: { id: id(103), title: 'E2E · Preparar guion del primer video' },
  },
  documents: {
    solicitado: { id: id(201), category: 'E2E Identidad' },
    subido: { id: id(202), category: 'E2E Propuesta', fileName: 'e2e-propuesta.pdf' },
  },
  approvals: {
    pendiente: {
      id: id(301),
      title: 'E2E · Calendario de contenido de enero',
      detail: 'Doce piezas para Instagram y TikTok.',
    },
    /** A second pending one, so asking for changes does not depend on the test that approves. */
    paraCambios: {
      id: id(302),
      title: 'E2E · Guion del video de bienvenida',
      detail: 'Dos minutos, voz en off.',
    },
  },
  invoices: {
    abierta: {
      id: id(401),
      stripeInvoiceId: 'in_e2e_0001',
      folio: 'E2E-0001',
      concept: 'E2E · Membresía Esencial',
      /** Cents, before IVA. */
      subtotal: 650_000,
    },
  },
} as const
