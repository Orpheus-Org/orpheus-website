import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import {
  assignableRoles,
  canWriteDoc,
  type ClientDoc,
  clientDocSections,
  COMMERCIAL_BASE,
  CONTRACT_CODES,
  CROSS_PROJECT_DOCS,
  DOC_CATALOG,
  DOC_GROUPS,
  DOC_KIND_IDS,
  DOC_MATRIX,
  type MatrixDoc,
  requiredDocKinds,
  RESULTS_DOCS,
} from '../app/config/docCatalog'
import { TARIFAS } from '../app/config/tarifas'
import type { TeamRole } from '../app/config/workspaceNav'
import { navIds, teamNav } from '../app/config/workspaceNav'
import { clientDocForms, clientes, teamMembers } from '../server/database/schema'

describe('document catalog', () => {
  it('has the 40 documents of the library, each in a known group', () => {
    expect(DOC_KIND_IDS).toHaveLength(40)
    for (const kind of DOC_KIND_IDS) expect(DOC_GROUPS).toContain(DOC_CATALOG[kind].grupo)
    expect(DOC_KIND_IDS.filter((k) => DOC_CATALOG[k].tipo === 'interno')).toEqual([
      'estimacion',
      'guiones-produccion',
      'motion-brief',
      'automation-qa',
      'experiment-log',
      'retro',
    ])
  })

  it('the matrix only names documents and codes that exist', () => {
    const priced = [...TARIFAS.servicios, ...TARIFAS.membresias].map((x) => x.cod)
    for (const code of CONTRACT_CODES) {
      expect(priced, code).toContain(code)
      for (const entry of DOC_MATRIX[code].docs as readonly MatrixDoc[])
        expect(DOC_KIND_IDS, `${code} → ${entry.kind}`).toContain(entry.kind)
    }
    for (const { kind } of [...CROSS_PROJECT_DOCS, ...RESULTS_DOCS])
      expect(DOC_KIND_IDS).toContain(kind)
  })

  it('a client with nothing contracted still has the commercial documents', () => {
    expect(requiredDocKinds([])).toEqual(COMMERCIAL_BASE)
  })

  it('a service brings in what it requires, not what is optional', () => {
    const kinds = requiredDocKinds(['SRV-03'])
    expect(kinds).toEqual([
      ...COMMERCIAL_BASE,
      'campanas-contenido',
      'calendario-contenido',
      'guiones-produccion',
    ])
    expect(requiredDocKinds(['SRV-03'], ['motion-brief', 'nope'])).toEqual([
      ...kinds,
      'motion-brief',
    ])
    // Unknown codes are ignored; a document two services share appears once.
    const both = requiredDocKinds(['SRV-05', 'SRV-07', 'SRV-99'])
    expect(both.filter((k) => k === 'oia')).toHaveLength(1)
  })

  it('sales joins on commercial documents, production on the rest', () => {
    expect(assignableRoles('propuesta')).toEqual(['direccion', 'desarrollo', 'ventas'])
    expect(assignableRoles('runbook')).toEqual(['direccion', 'desarrollo', 'produccion'])
    expect(canWriteDoc('ventas', 'propuesta')).toBe(true)
    expect(canWriteDoc('ventas', 'runbook')).toBe(false)
    expect(canWriteDoc('produccion', 'propuesta')).toBe(false)
    expect(canWriteDoc(null, 'propuesta')).toBe(false)
  })

  it('lays documents out once each: commercial, per service, then additions', () => {
    const contratado = ['SRV-05', 'SRV-07']
    const present = [...requiredDocKinds(contratado, ['retro']), 'qbr' as const]
    const s = clientDocSections(contratado, present)

    expect(s.comercial.cards.map((c) => c.kind)).toEqual([
      'diagnostico',
      // The OIA is the diagnosis's secondary option; these services require it,
      // so it sits with the commercial documents.
      'oia',
      'seleccion-servicios',
      'estimacion',
      'propuesta',
      'sow',
      'onboarding',
    ])
    expect(s.comercial.cards[1]!.nota).toEqual({
      tipo: 'secundario',
      valor: 'Discovery & Diagnostic Report',
    })
    expect(s.comercial.ofertas).toEqual([])

    const [srv05, srv07] = s.servicios
    expect(srv05!.tambienUsa).toEqual(['Operational Intelligence Assessment'])
    expect(srv05!.cards.map((c) => c.kind)).toEqual([
      'automation-blueprint',
      'data-flow-map',
      'automation-qa',
      'runbook',
    ])
    expect(srv05!.cards[0]!.nota).toEqual({ tipo: 'tambienEn', valor: 'SRV-07' })
    expect(srv05!.opcionales.map((o) => o.kind)).toEqual(['campaign-brief', 'customer-journey'])
    // Everything SRV-07 shares with SRV-05 was already placed; only its own is left.
    expect(srv07!.cards.map((c) => c.kind)).toEqual(['ai-agent-spec'])
    expect(srv07!.tambienUsa).toHaveLength(5)

    expect(s.agregados.map((c) => c.kind)).toEqual(['retro', 'qbr'])
    expect(s.biblioteca.map((d) => d.kind)).not.toContain('retro')
    expect(s.biblioteca.map((d) => d.kind)).toContain('kickoff')

    const all = [...s.comercial.cards, ...s.servicios.flatMap((x) => x.cards), ...s.agregados].map(
      (c) => c.kind
    )
    expect(new Set(all).size).toBe(all.length)
    expect(all.sort()).toEqual([...present].sort())
  })

  it('offers the secondary diagnosis when the client does not have it', () => {
    const s = clientDocSections([], requiredDocKinds([]))
    expect(s.comercial.ofertas.map((o) => [o.kind, o.de])).toEqual([['oia', 'diagnostico']])
    expect(s.servicios).toEqual([])
  })

  it('puts Documentos in the sidebar of the roles that work the library', () => {
    for (const role of ['direccion', 'desarrollo', 'produccion'] as const)
      expect(navIds(teamNav(role))).toContain('documentos')
    expect(navIds(teamNav('ventas'))).not.toContain('documentos')
  })
})

describe('document library — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente'
  const cookies = {} as Record<Who, string>
  const ids = {} as Record<TeamRole, string>
  let clienteId: string

  beforeAll(async () => {
    clienteId = await fx.cliente('Documentos Co')
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const) {
      const user = await fx.user('equipo', null, role)
      ids[role] = user.id
      await fx.db
        .insert(teamMembers)
        .values({ id: user.id, corto: `${role} Fx`, rol: role, color: 'rojo' })
      cookies[role] = await signInCookie(user.email)
    }
    cookies.cliente = await signInCookie((await fx.user('cliente', clienteId)).email)
  })

  afterAll(() => fx.cleanup())

  type Docs = {
    cliente: { contratado: string[]; docsExtra: string[] }
    docs: ClientDoc[]
    team: { id: string; teamRole: TeamRole }[]
    brief: { respondido: boolean; fecha: string | null }
  }
  const call = <T = Docs>(who: Who, url: string, method = 'GET', body?: object) =>
    $fetch<{ data: T }>(url, {
      method: method as 'GET',
      headers: { Cookie: cookies[who] },
      body,
    }).then((res) => res.data)
  const refused = (promise: Promise<unknown>, statusCode: number, label?: string) =>
    expect(promise, label).rejects.toMatchObject({ statusCode })
  const list = (who: Who, id = clienteId) => call(who, `/api/doc-forms?clienteId=${id}`)
  const patch = (who: Who, kind: string, body: object) =>
    call(who, `/api/doc-forms/${clienteId}/${kind}`, 'PATCH', body)
  const contract = (who: Who, contratado: string[]) =>
    call(who, `/api/doc-forms/${clienteId}/contract`, 'PUT', { contratado })
  const extra = (who: Who, kind: string, include: boolean) =>
    call(who, `/api/doc-forms/${clienteId}/extra`, 'POST', { kind, include })
  const doc = (d: Docs, kind: string) => d.docs.find((x) => x.kind === kind)

  it('a new client has the commercial documents, all untouched', async () => {
    const d = await list('ventas')
    expect(d.cliente.contratado).toEqual([])
    expect(d.docs.map((x) => x.kind)).toEqual(COMMERCIAL_BASE)
    expect(d.docs.every((x) => x.estado === 'pendiente' && !x.assignedTo && !x.removable)).toBe(
      true
    )
    expect(d.brief).toEqual({ respondido: false, fecha: null })
    expect(d.team.map((m) => m.id)).toEqual(expect.arrayContaining(Object.values(ids)))
  })

  it('is for the team only', async () => {
    await refused(list('cliente'), 403)
    await refused(call('cliente', '/api/doc-forms/summary'), 403)
    await refused(patch('cliente', 'propuesta', { estado: 'listo' }), 403)
    await refused(contract('cliente', ['SRV-03']), 403)
    await refused(extra('cliente', 'retro', true), 403)
    await refused($fetch(`/api/doc-forms?clienteId=${clienteId}`), 401)
    await refused(list('direccion', randomUUID()), 404)
  })

  it('only project managers record what the client contracted', async () => {
    await refused(contract('produccion', ['SRV-03']), 403)
    await refused(contract('ventas', ['SRV-03']), 403)
    await refused(contract('direccion', ['SRV-99']), 422)
    // Stored in catalog order whatever order it was sent in.
    const d = await contract('desarrollo', ['MEM-02', 'SRV-05', 'MEM-02'])
    expect(d.cliente.contratado).toEqual(['SRV-05', 'MEM-02'])
    expect(d.docs.map((x) => x.kind)).toEqual(requiredDocKinds(['SRV-05', 'MEM-02']))
  })

  it('a document is given only to a role that prepares it, by a role that does', async () => {
    let d = await patch('direccion', 'propuesta', { assignedTo: ids.ventas })
    expect(doc(d, 'propuesta')).toMatchObject({ assignedTo: ids.ventas, estado: 'pendiente' })
    await refused(patch('direccion', 'propuesta', { assignedTo: ids.produccion }), 422)
    await refused(patch('direccion', 'runbook', { assignedTo: ids.ventas }), 422)
    await refused(patch('direccion', 'propuesta', { assignedTo: randomUUID() }), 422)
    await refused(patch('produccion', 'propuesta', { estado: 'borrador' }), 403)
    await refused(patch('ventas', 'runbook', { estado: 'borrador' }), 403)
    d = await patch('direccion', 'propuesta', { assignedTo: null })
    expect(doc(d, 'propuesta')!.assignedTo).toBeNull()
  })

  it('moves a document through its states and says who did and when', async () => {
    let d = await patch('ventas', 'propuesta', { estado: 'revision' })
    expect(doc(d, 'propuesta')).toMatchObject({ estado: 'revision', removable: false })
    expect(doc(d, 'propuesta')!.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(doc(d, 'propuesta')!.authorName).toBe('ventas Fx')
    d = await patch('produccion', 'runbook', { estado: 'listo', assignedTo: ids.produccion })
    expect(doc(d, 'runbook')).toMatchObject({ estado: 'listo', assignedTo: ids.produccion })
    await refused(patch('direccion', 'runbook', { estado: 'terminado' }), 422)
    await refused(patch('direccion', 'runbook', {}), 422)
    await refused(patch('direccion', 'inventado', { estado: 'listo' }), 400)
    // Not part of this client's project until someone includes it.
    await refused(patch('direccion', 'qbr', { estado: 'borrador' }), 404)
    const rows = await fx.db
      .select()
      .from(clientDocForms)
      .where(eq(clientDocForms.clienteId, clienteId))
    expect(rows.map((r) => r.kind).sort()).toEqual(['propuesta', 'runbook'])
  })

  it('adds a document by hand and takes it back while untouched', async () => {
    await refused(extra('ventas', 'retro', true), 403)
    let d = await extra('produccion', 'retro', true)
    expect(doc(d, 'retro')).toMatchObject({ estado: 'pendiente', removable: true })
    // Including it twice changes nothing.
    d = await extra('produccion', 'retro', true)
    expect(d.cliente.docsExtra).toEqual(['retro'])
    d = await patch('direccion', 'retro', { assignedTo: ids.direccion })
    d = await extra('direccion', 'retro', false)
    expect(doc(d, 'retro')).toBeUndefined()
    expect(d.cliente.docsExtra).toEqual([])

    d = await extra('direccion', 'qbr', true)
    d = await patch('direccion', 'qbr', { estado: 'borrador' })
    await refused(extra('direccion', 'qbr', false), 409)
    // Required by the contract: there is nothing to take out.
    await refused(extra('direccion', 'runbook', false), 409)
  })

  it('removing a service keeps the documents someone started', async () => {
    const d = await contract('direccion', ['MEM-02'])
    // The runbook came with SRV-05 and is done; the untouched ones are gone.
    expect(doc(d, 'runbook')).toMatchObject({ estado: 'listo' })
    expect(doc(d, 'automation-blueprint')).toBeUndefined()
    expect(d.docs.map((x) => x.kind)).toEqual([...requiredDocKinds(['MEM-02'], ['qbr']), 'runbook'])
  })

  it('the front page counts ready documents and lists what is on my plate', async () => {
    type Summary = {
      clientes: { id: string; contratado: string[]; listos: number; total: number }[]
      mios: { clienteId: string; kind: string; estado: string }[]
    }
    const forMe = async (who: TeamRole) => {
      const s = await call<Summary>(who, '/api/doc-forms/summary')
      return {
        row: s.clientes.find((c) => c.id === clienteId)!,
        mios: s.mios.filter((m) => m.clienteId === clienteId).map((m) => `${m.kind}:${m.estado}`),
      }
    }
    await patch('direccion', 'sow', { assignedTo: ids.desarrollo })
    const direccion = await forMe('direccion')
    expect(direccion.row).toMatchObject({ contratado: ['MEM-02'], listos: 1, total: 14 })
    // In review first, then drafts, then untouched; nothing ready, nothing of
    // another role, nothing handed to someone else.
    expect(direccion.mios.slice(0, 2)).toEqual(['propuesta:revision', 'qbr:borrador'])
    expect(direccion.mios).toContain('diagnostico:pendiente')
    expect(direccion.mios).not.toContain('sow:pendiente')
    expect(direccion.mios.some((m) => m.startsWith('runbook'))).toBe(false)
    expect((await forMe('desarrollo')).mios).toEqual(['sow:pendiente'])
    expect((await forMe('ventas')).mios).toEqual([
      'seleccion-servicios:pendiente',
      'estimacion:pendiente',
    ])
    expect((await forMe('produccion')).mios).toEqual(['guiones-produccion:pendiente'])
  })

  it('stores nothing a client could read directly', async () => {
    const [row] = await fx.db.select().from(clientes).where(eq(clientes.id, clienteId))
    expect(row!.contratado).toEqual(['MEM-02'])
    await refused(call('cliente', `/api/doc-forms?clienteId=${clienteId}`), 403)
  })
})
