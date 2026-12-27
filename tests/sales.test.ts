import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { adminClient, signInCookie, testFixtures } from './helpers/session'
import {
  annualAmount,
  calendarUrl,
  commissionPct,
  DEFAULT_SCHEME,
  type Lead,
  leadCommission,
  leadValue,
  type SalesState,
} from '../app/config/sales'
import type { TeamRole } from '../app/config/workspaceNav'
import { navIds, teamNav } from '../app/config/workspaceNav'
import {
  appointments,
  clientBriefs,
  clientes,
  commissionScheme,
  leads,
  profiles,
} from '../server/database/schema'

describe('sales arithmetic', () => {
  const lead = (over: Partial<Lead>) =>
    ({ etapa: 'nuevo', cobrado: null, items: [], pago: 'mensual', ...over }) as Lead

  it('values a prospect by the price ranges of what it is interested in', () => {
    expect(leadValue(lead({ items: ['MEM-02'] }))).toEqual([12000, 12000])
    const [min, max] = leadValue(lead({ items: ['SRV-01', 'MEM-02', 'SRV-XX'] }))
    expect(min).toBeGreaterThan(12000)
    expect(max).toBeGreaterThanOrEqual(min)
    expect(leadValue(lead({}))).toEqual([0, 0])
  })

  it('once won with an amount collected, that amount is the value', () => {
    expect(leadValue(lead({ etapa: 'ganado', cobrado: 9000, items: ['MEM-02'] }))).toEqual([
      9000, 9000,
    ])
    // Won but nothing recorded yet: still the catalog range.
    expect(leadValue(lead({ etapa: 'ganado', items: ['MEM-02'] }))).toEqual([12000, 12000])
  })

  it('pays the annual rate only for a membership paid a year ahead', () => {
    expect(commissionPct(lead({ items: ['MEM-02'] }), DEFAULT_SCHEME)).toBe(10)
    expect(commissionPct(lead({ items: ['MEM-02'], pago: 'anual' }), DEFAULT_SCHEME)).toBe(15)
    // A service has no annual payment, whatever the field says.
    expect(commissionPct(lead({ items: ['SRV-07'], pago: 'anual' }), DEFAULT_SCHEME)).toBe(10)
  })

  it('counts commission on what was collected, never on the quote', () => {
    expect(leadCommission(lead({ items: ['MEM-02'] }), DEFAULT_SCHEME)).toBeNull()
    expect(leadCommission(lead({ items: ['MEM-02'], cobrado: 12000 }), DEFAULT_SCHEME)).toBe(1200)
    expect(
      leadCommission(lead({ items: ['MEM-02'], cobrado: 144000, pago: 'anual' }), DEFAULT_SCHEME)
    ).toBe(21600)
    expect(
      leadCommission(lead({ items: ['SRV-07'], cobrado: 10000 }), { mensual: 12, anual: 15 })
    ).toBe(1200)
  })

  it('fills in a year of a membership only when it is the one thing contracted', () => {
    expect(annualAmount(lead({ items: ['MEM-02'] }))).toBe(144000)
    expect(annualAmount(lead({ items: ['MEM-02', 'SRV-01'] }))).toBeNull()
    expect(annualAmount(lead({ items: ['SRV-01'] }))).toBeNull()
  })

  it('builds a calendar link in Mexico City time that ends after its duration', () => {
    const url = new URL(
      calendarUrl(
        { fecha: '2026-11-05', hora: '10:00', duracion: 90, notas: '' },
        { title: 'Diagnóstico · La Espiga', details: 'Con Mariana & equipo' }
      )
    )
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render')
    expect(url.searchParams.get('dates')).toBe('20261105T100000/20261105T113000')
    expect(url.searchParams.get('ctz')).toBe('America/Mexico_City')
    expect(url.searchParams.get('text')).toBe('Diagnóstico · La Espiga')
    expect(url.searchParams.get('details')).toBe('Con Mariana & equipo')
  })

  it('gives sales its workspace and Dirección the pipeline and commissions', () => {
    expect(navIds(teamNav('ventas'))).toEqual([
      'espacio',
      'pipeline',
      'briefs',
      'agenda',
      'tarifas',
      'comisiones',
    ])
    expect(navIds(teamNav('direccion'))).toEqual(expect.arrayContaining(['pipeline', 'comisiones']))
    for (const role of ['desarrollo', 'produccion', null] as const)
      for (const id of ['pipeline', 'briefs', 'agenda', 'tarifas', 'comisiones'])
        expect(navIds(teamNav(role)), `${role} ${id}`).not.toContain(id)
  })
})

describe('sales workspace — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente'
  const cookies = {} as Record<Who, string>
  const created: string[] = []
  let schemeBefore: (typeof commissionScheme.$inferSelect)[] = []
  type State = SalesState & {
    citaId?: string
    clienteId?: string
    inviteSent?: boolean
    inviteError?: string | null
  }
  /** Clients and invited accounts the conversion made, to remove afterwards. */
  const convertedClientes: string[] = []

  beforeAll(async () => {
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const)
      cookies[role] = await signInCookie((await fx.user('equipo', null, role)).email)
    cookies.cliente = await signInCookie(
      (await fx.user('cliente', await fx.cliente('Ventas Co'))).email
    )
    // The scheme is one shared row: put back whatever was there.
    schemeBefore = await fx.db.select().from(commissionScheme)
  })

  afterAll(async () => {
    const siteLeads = await fx.db
      .select({ id: leads.id })
      .from(leads)
      .where(inArray(leads.empresa, [siteEmpresa, `${siteEmpresa} 2`]))
    created.push(...siteLeads.map((l) => l.id))
    if (created.length) await fx.db.delete(leads).where(inArray(leads.id, created))
    if (convertedClientes.length) {
      const invited = await fx.db
        .select({ id: profiles.id })
        .from(profiles)
        .where(inArray(profiles.clienteId, convertedClientes))
      if (invited.length)
        await fx.db.delete(profiles).where(
          inArray(
            profiles.id,
            invited.map((p) => p.id)
          )
        )
      for (const { id } of invited) await adminClient().auth.admin.deleteUser(id)
      await fx.db.delete(clientes).where(inArray(clientes.id, convertedClientes))
    }
    await fx.db.delete(commissionScheme)
    if (schemeBefore.length) await fx.db.insert(commissionScheme).values(schemeBefore)
    await fx.cleanup()
  })

  const call = (who: Who, url: string, method = 'GET', body?: object) =>
    $fetch<{ data: State }>(url, {
      method: method as 'GET',
      headers: { Cookie: cookies[who] },
      body,
    }).then((res) => res.data)
  const refused = (promise: Promise<unknown>, statusCode: number, label?: string) =>
    expect(promise, label).rejects.toMatchObject({ statusCode })
  const empresa = `Prospecto ${randomUUID().slice(0, 8)}`
  const siteEmpresa = `Sitio ${randomUUID().slice(0, 8)}`
  const mine = (state: State) => state.leads.find((l) => l.empresa === empresa)!
  const add = async (who: Who, body: object) => {
    const state = await call(who, '/api/leads', 'POST', body)
    const lead = state.leads.find((l) => l.empresa === (body as { empresa: string }).empresa.trim())
    if (lead) created.push(lead.id)
    return state
  }

  it('is for sales and Dirección only', async () => {
    const writes: [string, string, object][] = [
      ['/api/leads', 'POST', { empresa: 'X', origen: 'sitio' }],
      [`/api/leads/${randomUUID()}`, 'PATCH', { etapa: 'ganado' }],
      ['/api/appointments', 'POST', {}],
      [`/api/appointments/${randomUUID()}`, 'PATCH', { hecha: true }],
      ['/api/commissions/scheme', 'PUT', { mensual: 50, anual: 50 }],
    ]
    for (const who of ['cliente', 'desarrollo', 'produccion'] as const) {
      await refused(call(who, '/api/leads'), 403, who)
      for (const [url, method, body] of writes)
        await refused(call(who, url, method, body), 403, `${who} ${method} ${url}`)
    }
    await refused($fetch('/api/leads'), 401)
    expect((await call('ventas', '/api/leads')).esquema).toEqual(expect.any(Object))
  })

  it('adds a prospect at the first stage, with its items in catalog order', async () => {
    const state = await add('ventas', {
      empresa: `  ${empresa} `,
      contacto: 'Mariana Ortiz',
      correo: '',
      whatsapp: '442 111 2233',
      origen: 'sitio',
      interes: 'caliente',
      items: ['MEM-02', 'SRV-01', 'MEM-02'],
      accion: 'Primera llamada',
      fechaAccion: '2026-11-07',
    })
    expect(mine(state)).toMatchObject({
      empresa,
      correo: null,
      whatsapp: '442 111 2233',
      etapa: 'nuevo',
      interes: 'caliente',
      items: ['SRV-01', 'MEM-02'],
      accion: 'Primera llamada',
      fechaAccion: '2026-11-07',
      cobrado: null,
      pago: 'mensual',
    })
  })

  it('refuses a prospect it cannot place', async () => {
    const post = (body: object) =>
      call('ventas', '/api/leads', 'POST', { empresa: 'X', origen: 'sitio', ...body })
    await refused(post({ empresa: ' ' }), 422)
    await refused(post({ origen: 'radio' }), 422)
    await refused(post({ interes: 'hirviendo' }), 422)
    await refused(post({ items: ['SRV-99'] }), 422)
    await refused(post({ correo: 'no-es-correo' }), 422)
    await refused(post({ fechaAccion: '7 de noviembre' }), 422)
  })

  it('moves a prospect, warms it up, and records what was collected', async () => {
    const id = mine(await call('direccion', '/api/leads')).id
    const patch = (who: Who, body: object) => call(who, `/api/leads/${id}`, 'PATCH', body)
    expect(mine(await patch('ventas', { etapa: 'contactado', interes: 'tibio' }))).toMatchObject({
      etapa: 'contactado',
      interes: 'tibio',
    })
    expect(
      mine(await patch('direccion', { etapa: 'ganado', cobrado: 144000, pago: 'anual' }))
    ).toMatchObject({ etapa: 'ganado', cobrado: 144000, pago: 'anual' })
    // Zero collected is nothing collected.
    expect(mine(await patch('ventas', { cobrado: 0 })).cobrado).toBeNull()
    await refused(patch('ventas', { etapa: 'archivado' }), 422)
    await refused(patch('ventas', { cobrado: -5 }), 422)
    await refused(patch('ventas', { cobrado: 10.5 }), 422)
    await refused(patch('ventas', {}), 422)
    // Fields that are not the seller's to set are refused, not ignored.
    await refused(patch('ventas', { ownerId: randomUUID() }), 422)
    await refused(call('ventas', `/api/leads/${randomUUID()}`, 'PATCH', { etapa: 'nuevo' }), 404)
    await refused(call('ventas', '/api/leads/nope', 'PATCH', { etapa: 'nuevo' }), 400)
  })

  it('books an appointment, which becomes the next action and may move the stage', async () => {
    const id = mine(await call('ventas', '/api/leads')).id
    const book = (body: object) =>
      call('ventas', '/api/appointments', 'POST', {
        leadId: id,
        tipo: 'seguimiento',
        modalidad: 'llamada',
        fecha: '2026-11-06',
        hora: '13:00',
        ...body,
      })
    // Closed prospects (won or lost) take no more appointments.
    await refused(book({}), 409)
    await call('ventas', `/api/leads/${id}`, 'PATCH', { etapa: 'nuevo' })

    let state = await book({ duracion: 30 })
    expect(mine(state)).toMatchObject({
      etapa: 'nuevo',
      accion: 'Seguimiento · Llamada',
      fechaAccion: '2026-11-06',
    })
    const first = state.citas.find((c) => c.id === state.citaId)!
    expect(first).toMatchObject({ leadId: id, duracion: 30, hecha: false, hora: '13:00' })

    state = await book({ tipo: 'diagnostico', modalidad: 'videollamada', fecha: '2026-11-09' })
    expect(mine(state)).toMatchObject({
      etapa: 'diagnostico',
      accion: 'Diagnóstico · Videollamada',
      fechaAccion: '2026-11-09',
    })
    expect(state.citas.find((c) => c.id === state.citaId)!.duracion).toBe(60)
    // A diagnosis never moves a prospect backwards.
    await call('ventas', `/api/leads/${id}`, 'PATCH', { etapa: 'negociacion' })
    expect(mine(await book({ tipo: 'diagnostico', modalidad: 'presencial' })).etapa).toBe(
      'negociacion'
    )

    await refused(book({ hora: '25:00' }), 422)
    await refused(book({ fecha: 'mañana' }), 422)
    await refused(book({ duracion: 45 }), 422)
    await refused(book({ tipo: 'cafe' }), 422)
    await refused(book({ leadId: randomUUID() }), 404)

    state = await call('direccion', `/api/appointments/${first.id}`, 'PATCH', { hecha: true })
    expect(state.citas.find((c) => c.id === first.id)!.hecha).toBe(true)
    await refused(
      call('ventas', `/api/appointments/${randomUUID()}`, 'PATCH', { hecha: true }),
      404
    )
  })

  it('only Dirección sets the commission percentages, in half-point steps', async () => {
    const put = (who: Who, body: object) => call(who, '/api/commissions/scheme', 'PUT', body)
    await refused(put('ventas', { mensual: 50, anual: 50 }), 403)
    expect((await put('direccion', { mensual: 12, anual: 15.5 })).esquema).toEqual({
      mensual: 12,
      anual: 15.5,
    })
    // Sales sees what Dirección set.
    expect((await call('ventas', '/api/leads')).esquema).toEqual({ mensual: 12, anual: 15.5 })
    await refused(put('direccion', { mensual: 10.3, anual: 15 }), 422)
    await refused(put('direccion', { mensual: 60, anual: 15 }), 422)
    await refused(put('direccion', { mensual: 10 }), 422)
    expect((await put('direccion', { mensual: 10, anual: 15 })).esquema).toEqual(DEFAULT_SCHEME)
  })

  // --- the public brief lands on the board ---

  const siteCorreo = `sitio-${randomUUID().slice(0, 8)}@example.com`
  const siteAnswers = {
    nombre: 'Mariana Ortiz',
    empresa: siteEmpresa,
    correo: siteCorreo.toUpperCase(),
    whatsapp: '442 111 2233',
    problema: 'Los pedidos por WhatsApp se pierden.',
    servicios: ['Contenido', 'Automatización'],
    inversion: '$10,000 a $20,000',
    desconocido: 'no es una pregunta del brief',
  }
  const submit = (body: object) =>
    $fetch<{ data: { received: boolean } }>('/api/brief/lead', { method: 'POST', body })
  const siteLead = async (name = siteEmpresa) =>
    (await call('ventas', '/api/leads')).leads.filter((l) => l.empresa === name)
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

  it('turns a brief sent from the site, by anyone, into a prospect with its answers', async () => {
    expect((await submit({ answers: siteAnswers })).data).toEqual({ received: true })
    const [lead, ...rest] = await siteLead()
    expect(rest).toEqual([])
    expect(lead).toMatchObject({
      contacto: 'Mariana Ortiz',
      correo: siteCorreo,
      whatsapp: '442 111 2233',
      origen: 'sitio',
      etapa: 'nuevo',
      interes: 'tibio',
      clienteId: null,
    })
    expect(lead!.brief!.answers).toMatchObject({ problema: siteAnswers.problema })
    // Only the brief's own questions are kept.
    expect(lead!.brief!.answers).not.toHaveProperty('desconocido')
    expect(lead!.fechaAccion).toEqual(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/))
  })

  it('updates that prospect when the same contact sends again, and books the slot it picks', async () => {
    const fecha = inDays(3)
    await submit({
      answers: { ...siteAnswers, problema: 'Corregido.' },
      cita: { fecha, hora: '10:30' },
    })
    const [lead, ...rest] = await siteLead()
    expect(rest).toEqual([])
    expect(lead).toMatchObject({
      etapa: 'diagnostico',
      accion: 'Diagnóstico · Videollamada',
      fechaAccion: fecha,
    })
    expect(lead!.brief!.answers.problema).toBe('Corregido.')

    // Picking another slot moves the appointment; it never piles up.
    await submit({ answers: siteAnswers, cita: { fecha: inDays(4), hora: '12:00' } })
    const citas = await fx.db.select().from(appointments).where(eq(appointments.leadId, lead!.id))
    expect(citas).toHaveLength(1)
    expect(citas[0]).toMatchObject({
      fecha: inDays(4),
      hora: '12:00',
      tipo: 'diagnostico',
      createdBy: null,
      hecha: false,
    })

    // A different company from the same address is a different prospect.
    await submit({ answers: { ...siteAnswers, empresa: `${siteEmpresa} 2` } })
    expect(await siteLead(`${siteEmpresa} 2`)).toHaveLength(1)
  })

  it('refuses a brief it cannot follow up or that asks for too much', async () => {
    const bad = (body: object) => refused(submit(body), 422)
    await bad({ answers: { ...siteAnswers, empresa: ' ' } })
    await bad({ answers: { ...siteAnswers, nombre: '' } })
    await bad({ answers: { ...siteAnswers, correo: '', whatsapp: '' } })
    await bad({ answers: { ...siteAnswers, correo: 'no-es-correo' } })
    await bad({ answers: { ...siteAnswers, problema: 'x'.repeat(3001) } })
    await bad({ answers: { ...siteAnswers, servicios: Array(31).fill('a') } })
    await bad({ answers: siteAnswers, cita: { fecha: inDays(-2), hora: '10:00' } })
    await bad({ answers: siteAnswers, cita: { fecha: inDays(90), hora: '10:00' } })
    await bad({ answers: siteAnswers, cita: { fecha: inDays(3), hora: '9am' } })
    await bad({})
  })

  // --- a won prospect becomes a client ---

  it('only Dirección turns a won prospect into a client, carrying brief and services', async () => {
    const [lead] = await siteLead()
    const id = lead!.id
    const account = { iniciales: 'SO', tipo: 'Contenido', linea: 2 }
    const convert = (who: Who, body: object = account) =>
      call(who, `/api/leads/${id}/convert`, 'POST', body)
    for (const who of ['ventas', 'desarrollo', 'produccion', 'cliente'] as const)
      await refused(convert(who), 403, who)
    // Not won yet.
    await refused(convert('direccion'), 409)
    await call('ventas', `/api/leads/${id}`, 'PATCH', {
      etapa: 'ganado',
      items: ['MEM-02', 'SRV-05', 'SRV-08'],
      cobrado: 12000,
    })
    await refused(convert('direccion', { ...account, iniciales: 'DEMASIADO' }), 422)
    await refused(convert('direccion', { ...account, correo: 'nope' }), 422)

    const state = await convert('direccion')
    convertedClientes.push(state.clienteId!)
    expect(state.inviteSent).toBe(true)
    expect(state.leads.find((l) => l.id === id)!.clienteId).toBe(state.clienteId)
    // Its brief is now the client's, and no longer listed as a prospect's.
    expect(state.briefsClientes.find((b) => b.clienteId === state.clienteId)).toMatchObject({
      empresa: siteEmpresa,
      origen: 'sitio',
    })

    const [cliente] = await fx.db.select().from(clientes).where(eq(clientes.id, state.clienteId!))
    expect(cliente).toMatchObject({
      empresa: siteEmpresa,
      contacto: 'Mariana Ortiz',
      correo: siteCorreo,
      iniciales: 'SO',
      linea: 2,
    })
    // Every code sold that the document library knows as a contract.
    expect(cliente!.contratado).toEqual(expect.arrayContaining(['MEM-02', 'SRV-05']))
    const [brief] = await fx.db
      .select()
      .from(clientBriefs)
      .where(eq(clientBriefs.clienteId, state.clienteId!))
    expect(brief).toMatchObject({ status: 'submitted', source: 'sitio' })
    const [profile] = await fx.db
      .select()
      .from(profiles)
      .where(eq(profiles.clienteId, state.clienteId!))
    expect(profile).toMatchObject({ role: 'cliente' })

    // Once is enough.
    await refused(convert('direccion'), 409)
    await refused(call('direccion', `/api/leads/${randomUUID()}/convert`, 'POST', account), 404)
  })

  it('needs an address to invite, and will not take one a client already has', async () => {
    const state = await add('ventas', { empresa: `${empresa} sin correo`, origen: 'referido' })
    const lead = state.leads.find((l) => l.empresa === `${empresa} sin correo`)!
    await call('ventas', `/api/leads/${lead.id}`, 'PATCH', { etapa: 'ganado' })
    const account = { iniciales: 'SC', tipo: 'CRM', linea: 1 }
    await refused(call('direccion', `/api/leads/${lead.id}/convert`, 'POST', account), 422)
    await refused(
      call('direccion', `/api/leads/${lead.id}/convert`, 'POST', {
        ...account,
        correo: siteCorreo,
      }),
      409
    )
  })
})
