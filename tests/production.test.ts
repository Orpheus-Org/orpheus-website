import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import {
  type Campaign,
  canMoveScript,
  fileKind,
  type ProductionState,
  shootCalendarUrl,
} from '../app/config/production'
import type { TeamRole } from '../app/config/workspaceNav'
import { clientNav, navIds, teamNav } from '../app/config/workspaceNav'
import { storageSafeName } from '../app/utils/storagePath'
import { approvals, clientes, documents, tasks } from '../server/database/schema'

describe('production rules', () => {
  it('lets production send a draft and mark a recording, and only the approver approve', () => {
    expect(canMoveScript('produccion', 'borrador', 'por_aprobar')).toBe(true)
    expect(canMoveScript('produccion', 'aprobado', 'grabado')).toBe(true)
    expect(canMoveScript('produccion', 'por_aprobar', 'aprobado')).toBe(false)
    expect(canMoveScript('produccion', 'por_aprobar', 'borrador')).toBe(false)
    expect(canMoveScript('direccion', 'por_aprobar', 'aprobado')).toBe(true)
    expect(canMoveScript('direccion', 'por_aprobar', 'borrador')).toBe(true)
    expect(canMoveScript('direccion', 'aprobado', 'borrador')).toBe(true)
    // Nobody skips the approval, and a recorded script stays recorded.
    expect(canMoveScript('direccion', 'borrador', 'aprobado')).toBe(false)
    expect(canMoveScript('direccion', 'borrador', 'grabado')).toBe(false)
    expect(canMoveScript('direccion', 'grabado', 'borrador')).toBe(false)
    for (const role of ['ventas', 'desarrollo', null] as const)
      expect(canMoveScript(role, 'borrador', 'por_aprobar'), String(role)).toBe(false)
  })

  it('builds a calendar link in Mexico City time with the place and the client invited', () => {
    const url = new URL(
      shootCalendarUrl(
        {
          tipo: 'grabacion',
          titulo: 'Barista & reseñas',
          fecha: '2026-11-05',
          hora: '09:30',
          duracion: 120,
          lugar: 'Café Norte · barra',
          notas: 'Llevar luz',
        },
        { empresa: 'Café Norte', correo: 'laura@example.com', guiones: ['Uno', 'Dos'] }
      )
    )
    expect(url.searchParams.get('dates')).toBe('20261105T093000/20261105T113000')
    expect(url.searchParams.get('ctz')).toBe('America/Mexico_City')
    expect(url.searchParams.get('text')).toBe('Grabación · Café Norte · Barista & reseñas')
    expect(url.searchParams.get('location')).toBe('Café Norte · barra')
    expect(url.searchParams.get('add')).toBe('laura@example.com')
    expect(url.searchParams.get('details')).toBe(
      'Grabación · Café Norte. Café Norte · barra\nGuiones: Uno, Dos\nLlevar luz'
    )
  })

  it('tells what a file is from its name', () => {
    expect(fileKind('Toma 1.MOV')).toBe('video')
    expect(fileKind('menu.jpeg')).toBe('foto')
    expect(fileKind('guion.pdf')).toBe('pdf')
    expect(fileKind('notas.zip')).toBe('archivo')
  })

  it('turns a file name into a storage key the bucket accepts', () => {
    expect(storageSafeName('Menú de otoño (v2).mp4')).toBe('Menu_de_otono_v2_.mp4')
    expect(storageSafeName('../../etc/passwd')).toBe('etc_passwd')
    expect(storageSafeName('ñ')).toBe('n')
    expect(storageSafeName('¿?')).toBe('archivo')
    expect(storageSafeName(`${'a'.repeat(300)}.mov`)).toHaveLength(120)
  })

  it('gives production its sections, Dirección the same under Contenido, and nobody else', () => {
    const own = ['rodajes', 'guiones', 'material', 'calendario']
    expect(navIds(teamNav('produccion'))).toEqual([
      'espacio',
      ...own,
      'tablero',
      'aprobaciones',
      'documentos',
    ])
    expect(teamNav('direccion').groups).toEqual([
      { id: 'contenido', items: own.map((id) => ({ id })) },
    ])
    for (const role of ['desarrollo', 'ventas', null] as const)
      for (const id of own) expect(navIds(teamNav(role)), `${role} ${id}`).not.toContain(id)
  })

  it('shows a client Campañas only when it is turned on for its project', () => {
    expect(navIds(clientNav(['campanas']))).toContain('campanas')
    expect(navIds(clientNav([]))).not.toContain('campanas')
  })
})

describe('production workspace — API', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  type Who = TeamRole | 'cliente' | 'otroCliente'
  const cookies = {} as Record<Who, string>
  type State = ProductionState & { scriptId?: string; shootId?: string }
  let clienteId = ''
  let otroId = ''

  beforeAll(async () => {
    for (const role of ['direccion', 'desarrollo', 'produccion', 'ventas'] as const)
      cookies[role] = await signInCookie((await fx.user('equipo', null, role)).email)
    clienteId = await fx.cliente(`Producción ${randomUUID().slice(0, 8)}`)
    otroId = await fx.cliente(`Otro ${randomUUID().slice(0, 8)}`)
    cookies.cliente = await signInCookie((await fx.user('cliente', clienteId)).email)
    cookies.otroCliente = await signInCookie((await fx.user('cliente', otroId)).email)
  })
  afterAll(() => fx.cleanup())

  const call = <T = State>(who: Who, url: string, method = 'GET', body?: object) =>
    $fetch<{ data: T }>(url, {
      method: method as 'GET',
      headers: { Cookie: cookies[who] },
      body,
    }).then((res) => res.data)
  const refused = (promise: Promise<unknown>, statusCode: number, label?: string) =>
    expect(promise, label).rejects.toMatchObject({ statusCode })
  const piece = (over: object = {}) => ({
    clienteId,
    titulo: 'Reel del nuevo menú',
    fecha: '2026-12-30',
    formato: 'Reel',
    canal: 'Instagram',
    ...over,
  })
  const ofClient = (state: State) => ({
    piezas: state.piezas.filter((p) => p.clienteId === clienteId),
    guiones: state.guiones.filter((g) => g.clienteId === clienteId),
    rodajes: state.rodajes.filter((r) => r.clienteId === clienteId),
    campanas: state.campanas.filter((c) => c.clienteId === clienteId),
    material: state.material.filter((m) => m.clienteId === clienteId),
  })

  it('is for production and Dirección only', async () => {
    const id = randomUUID()
    const writes: [string, string, object][] = [
      ['/api/content-pieces', 'POST', piece()],
      [`/api/content-pieces/${id}`, 'PATCH', { etapa: 'guion' }],
      ['/api/scripts', 'POST', { clienteId, titulo: 'X', formato: 'Reel', canal: 'TikTok' }],
      [`/api/scripts/${id}`, 'PATCH', { gancho: 'x' }],
      ['/api/shoots', 'POST', {}],
      [`/api/shoots/${id}`, 'PATCH', { hecho: true }],
      ['/api/campaigns', 'POST', { clienteId, nombre: 'X', canal: 'Instagram' }],
      [`/api/campaigns/${id}`, 'PATCH', { estado: 'activa' }],
      [`/api/documents/${id}/send`, 'POST', {}],
    ]
    for (const who of ['cliente', 'desarrollo', 'ventas'] as const) {
      await refused(call(who, '/api/production'), 403, who)
      for (const [url, method, body] of writes)
        await refused(call(who, url, method, body), 403, `${who} ${method} ${url}`)
    }
    const state = await call('produccion', '/api/production')
    expect(state.clientes.map((c) => c.id)).toEqual(expect.arrayContaining([clienteId, otroId]))
    expect(ofClient(await call('direccion', '/api/production')).piezas).toEqual([])
  })

  it('keeps a content calendar per client', async () => {
    await refused(call('produccion', '/api/content-pieces', 'POST', piece({ formato: 'GIF' })), 422)
    await refused(
      call('produccion', '/api/content-pieces', 'POST', piece({ fecha: 'mañana' })),
      422
    )
    await refused(
      call('produccion', '/api/content-pieces', 'POST', piece({ clienteId: randomUUID() })),
      404
    )

    let state = await call('produccion', '/api/content-pieces', 'POST', piece())
    const [added] = ofClient(state).piezas
    expect(added).toMatchObject({ etapa: 'idea', responsable: 'produccion', formato: 'Reel' })

    state = await call('direccion', `/api/content-pieces/${added!.id}`, 'PATCH', {
      etapa: 'edicion',
      responsable: 'direccion',
      fecha: '2027-01-04',
    })
    expect(ofClient(state).piezas[0]).toMatchObject({
      etapa: 'edicion',
      responsable: 'direccion',
      fecha: '2027-01-04',
    })
    await refused(call('produccion', `/api/content-pieces/${added!.id}`, 'PATCH', {}), 422)
    await refused(
      call('produccion', `/api/content-pieces/${added!.id}`, 'PATCH', { clienteId: otroId }),
      422
    )
    await refused(
      call('produccion', `/api/content-pieces/${randomUUID()}`, 'PATCH', { etapa: 'guion' }),
      404
    )
    await refused(call('produccion', '/api/content-pieces/nope', 'PATCH', { etapa: 'guion' }), 400)
  })

  it('takes a script from draft to recorded, with the approval in between', async () => {
    let state = await call('produccion', '/api/content-pieces', 'POST', piece({ titulo: 'Origen' }))
    const origen = ofClient(state).piezas.find((p) => p.titulo === 'Origen')!
    const otra = ofClient(
      await call(
        'produccion',
        '/api/content-pieces',
        'POST',
        piece({ clienteId: otroId, titulo: 'Ajena' })
      )
    )
    expect(otra.piezas.some((p) => p.titulo === 'Ajena')).toBe(false)
    const ajena = (await call('produccion', '/api/production')).piezas.find(
      (p) => p.titulo === 'Ajena' && p.clienteId === otroId
    )!

    const body = { clienteId, titulo: 'Origen: Chiapas', formato: 'Video', canal: 'YouTube' }
    // A script cannot hang from another client's publication.
    await refused(call('produccion', '/api/scripts', 'POST', { ...body, pieceId: ajena.id }), 422)

    state = await call('produccion', '/api/scripts', 'POST', { ...body, pieceId: origen.id })
    const id = state.scriptId!
    const script = () => ofClient(state).guiones.find((g) => g.id === id)!
    expect(script()).toMatchObject({
      estado: 'borrador',
      pieceId: origen.id,
      escenas: [{ toma: '', accion: '', voz: '' }],
    })
    // The publication now has a script in progress.
    expect(ofClient(state).piezas.find((p) => p.id === origen.id)!.etapa).toBe('guion')

    state = await call('produccion', `/api/scripts/${id}`, 'PATCH', {
      gancho: 'De la finca a tu mesa',
      cta: 'Compra el grano',
      duracion: '2 min',
      notas: 'Usar fotos del productor',
      escenas: [
        { toma: 'Archivo', accion: 'Fotos de la finca', voz: 'Dónde nace el grano.' },
        { toma: 'Detalle', accion: 'Tostado', voz: 'Cómo lo tostamos.' },
      ],
    })
    expect(script().escenas).toHaveLength(2)
    expect(script().gancho).toBe('De la finca a tu mesa')
    await refused(
      call('produccion', `/api/scripts/${id}`, 'PATCH', { escenas: [{ toma: 'x' }] }),
      422
    )

    // Not approved yet: it cannot be marked as recorded by anyone.
    await refused(call('direccion', `/api/scripts/${id}`, 'PATCH', { estado: 'grabado' }), 409)

    state = await call('produccion', `/api/scripts/${id}`, 'PATCH', { estado: 'por_aprobar' })
    expect(script().estado).toBe('por_aprobar')
    const pending = await fx.db.select().from(tasks).where(eq(tasks.clienteId, clienteId))
    expect(pending).toHaveLength(1)
    expect(pending[0]).toMatchObject({
      title: 'Aprobar guion: Origen: Chiapas',
      owner: 'equipo',
      internalOnly: true,
      priority: 'high',
    })

    // Approving is not production's.
    await refused(call('produccion', `/api/scripts/${id}`, 'PATCH', { estado: 'aprobado' }), 403)
    state = await call('direccion', `/api/scripts/${id}`, 'PATCH', { estado: 'aprobado' })
    expect(script().estado).toBe('aprobado')

    state = await call('produccion', `/api/scripts/${id}`, 'PATCH', { estado: 'grabado' })
    expect(script().estado).toBe('grabado')
    expect(ofClient(state).piezas.find((p) => p.id === origen.id)!.etapa).toBe('grabado')
    // Saving text without changing state leaves no second task behind.
    await call('produccion', `/api/scripts/${id}`, 'PATCH', { notas: '', estado: 'grabado' })
    expect(await fx.db.select().from(tasks).where(eq(tasks.clienteId, clienteId))).toHaveLength(1)
  })

  it('books dates, and a recording that is done records its approved scripts', async () => {
    const make = async (titulo: string, approve: boolean) => {
      const made = await call('produccion', '/api/scripts', 'POST', {
        clienteId,
        titulo,
        formato: 'Reel',
        canal: 'TikTok',
      })
      if (approve) {
        await call('produccion', `/api/scripts/${made.scriptId}`, 'PATCH', {
          estado: 'por_aprobar',
        })
        await call('direccion', `/api/scripts/${made.scriptId}`, 'PATCH', { estado: 'aprobado' })
      }
      return made.scriptId!
    }
    const aprobado = await make('Barista', true)
    const borrador = await make('Reseñas', false)
    const ajeno = (
      await call('produccion', '/api/scripts', 'POST', {
        clienteId: otroId,
        titulo: 'Ajeno',
        formato: 'Reel',
        canal: 'TikTok',
      })
    ).scriptId!

    const body = {
      clienteId,
      tipo: 'grabacion',
      titulo: 'Barista y reseñas',
      fecha: '2026-12-29',
      hora: '09:00',
      lugar: 'Barra',
      guiones: [aprobado, borrador],
    }
    await refused(call('produccion', '/api/shoots', 'POST', { ...body, hora: '9am' }), 422)
    await refused(call('produccion', '/api/shoots', 'POST', { ...body, tipo: 'fiesta' }), 422)
    await refused(call('produccion', '/api/shoots', 'POST', { ...body, guiones: [ajeno] }), 422)

    let state = await call('produccion', '/api/shoots', 'POST', body)
    const shoot = () => ofClient(state).rodajes.find((r) => r.id === state.shootId)!
    const shootId = state.shootId!
    expect(shoot()).toMatchObject({ duracion: 120, hecho: false, lugar: 'Barra' })
    expect([...shoot().guiones].sort()).toEqual([aprobado, borrador].sort())

    const entrega = await call('produccion', '/api/shoots', 'POST', {
      ...body,
      tipo: 'entrega',
      titulo: 'Reel del barista',
      guiones: [],
    })
    expect(entrega.rodajes.find((r) => r.id === entrega.shootId)!.duracion).toBe(30)

    state = await call('produccion', `/api/shoots/${shootId}`, 'PATCH', { hecho: true })
    state.shootId = shootId
    expect(shoot().hecho).toBe(true)
    const estado = (id: string) => ofClient(state).guiones.find((g) => g.id === id)!.estado
    expect(estado(aprobado)).toBe('grabado')
    // A draft was not approved, so the recording does not turn it into recorded.
    expect(estado(borrador)).toBe('borrador')
    await refused(call('produccion', `/api/shoots/${randomUUID()}`, 'PATCH', { hecho: true }), 404)
  })

  it('lists campaigns to the client only when the module is on', async () => {
    await refused(
      call('produccion', '/api/campaigns', 'POST', { clienteId, nombre: 'X', canal: '' }),
      422
    )
    let state = await call('direccion', '/api/campaigns', 'POST', {
      clienteId,
      nombre: 'Temporada de otoño',
      canal: 'Instagram',
      estado: 'activa',
      inicio: '2026-11-01',
    })
    const [campaign] = ofClient(state).campanas
    expect(campaign).toMatchObject({ estado: 'activa', inicio: '2026-11-01', resultado: '' })
    state = await call('produccion', `/api/campaigns/${campaign!.id}`, 'PATCH', {
      resultado: '6.2k alcance',
      inicio: null,
    })
    expect(ofClient(state).campanas[0]).toMatchObject({ resultado: '6.2k alcance', inicio: null })

    // Off for this client: the section does not exist for it.
    await refused(call('cliente', '/api/campaigns'), 404)
    await fx.db
      .update(clientes)
      .set({ modulos: ['campanas'] })
      .where(eq(clientes.id, clienteId))
    const own = await call<Campaign[]>('cliente', '/api/campaigns')
    expect(own.map((c) => c.nombre)).toEqual(['Temporada de otoño'])
    await refused(call('otroCliente', `/api/campaigns?clienteId=${clienteId}`), 403)
    // The team reads them whatever the client has turned on.
    expect(await call<Campaign[]>('desarrollo', `/api/campaigns?clienteId=${otroId}`)).toEqual([])
  })

  it('keeps production files inside the team until one is sent to approval', async () => {
    const scriptId = (
      await call('produccion', '/api/scripts', 'POST', {
        clienteId,
        titulo: 'Material',
        formato: 'Reel',
        canal: 'TikTok',
      })
    ).scriptId!
    const register = (who: Who, over: object) =>
      call<{ id: string; visibleToClient: boolean; scriptId: string | null }>(
        who,
        '/api/documents',
        'POST',
        {
          clienteId,
          direction: 'team_upload',
          category: 'crudos',
          bucketPath: `${clienteId}/team_upload/crudos/${randomUUID()}-toma.mp4`,
          fileName: 'toma.mp4',
          mimeType: 'video/mp4',
          sizeBytes: 10,
          ...over,
        }
      )
    const path = (folder: string, direction = 'team_upload') =>
      `${clienteId}/${direction}/${folder}/${randomUUID()}-toma.mp4`

    const crudo = await register('produccion', { scriptId })
    expect(crudo).toMatchObject({ visibleToClient: false, scriptId })
    const editado = await register('produccion', {
      category: 'editados',
      bucketPath: path('editados'),
      fileName: 'reel-v1.mp4',
    })
    expect(editado.visibleToClient).toBe(false)
    const entrega = await register('produccion', {
      category: 'externo',
      bucketPath: path('externo'),
    })
    expect(entrega.visibleToClient).toBe(true)
    // Any other folder keeps sharing with the client, as before.
    const otro = await register('desarrollo', {
      category: 'entregables',
      bucketPath: path('entregables'),
    })
    expect(otro.visibleToClient).toBe(true)
    await refused(
      register('produccion', { scriptId: randomUUID(), bucketPath: path('crudos') }),
      422
    )

    // A client cannot hide its own upload, nor use an internal folder's name to.
    const propio = await register('cliente', {
      direction: 'client_upload',
      bucketPath: path('crudos', 'client_upload'),
      visibleToClient: false,
    })
    expect(propio.visibleToClient).toBe(true)

    const visibles = await call<{ id: string }[]>('cliente', '/api/documents')
    const ids = visibles.map((d) => d.id)
    expect(ids).toEqual(expect.arrayContaining([entrega.id, otro.id, propio.id]))
    expect(ids).not.toContain(crudo.id)
    expect(ids).not.toContain(editado.id)

    let state = await call('produccion', '/api/production')
    const file = (id: string) => ofClient(state).material.find((m) => m.id === id)!
    expect(file(crudo.id)).toMatchObject({ carpeta: 'crudos', visible: false, scriptId })
    expect(file(propio.id)).toMatchObject({ deCliente: true, visible: true })

    state = await call('produccion', `/api/documents/${editado.id}/send`, 'POST')
    expect(file(editado.id)).toMatchObject({ carpeta: 'externo', visible: true })
    const asked = await fx.db.select().from(approvals).where(eq(approvals.clienteId, clienteId))
    expect(asked).toHaveLength(1)
    expect(asked[0]).toMatchObject({
      title: 'reel-v1.mp4',
      documentId: editado.id,
      status: 'pending',
    })
    expect((await call<{ id: string }[]>('cliente', '/api/documents')).map((d) => d.id)).toContain(
      editado.id
    )
    // Already with the client: not sent twice.
    await refused(call('produccion', `/api/documents/${editado.id}/send`, 'POST'), 409)
    await refused(call('produccion', `/api/documents/${propio.id}/send`, 'POST'), 400)
    await refused(call('produccion', `/api/documents/${randomUUID()}/send`, 'POST'), 404)
    expect(
      (await fx.db.select().from(documents).where(eq(documents.id, crudo.id)))[0]!.visibleToClient
    ).toBe(false)
  })
})
