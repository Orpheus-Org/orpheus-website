import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { signInCookie, testFixtures } from './helpers/session'
import { documents } from '../server/database/schema'

interface DocumentRow {
  id: string
  fileName: string | null
  direction: string
  visibleToClient: boolean
}

/** What a client may list and register through `/api/documents` — the API half of
 * the file rules; `tests/data-access.test.ts` covers the bucket itself. */
describe('/api/documents', async () => {
  await setup({ server: true })

  const fx = testFixtures()
  let clienteA: string
  let clienteB: string
  let clientCookie: string
  let teamCookie: string

  const file = (bucketPath: string) => ({
    bucketPath,
    fileName: bucketPath.split('/').pop()!,
    mimeType: 'text/plain',
    sizeBytes: 7,
  })

  beforeAll(async () => {
    clienteA = await fx.cliente('Cliente A')
    clienteB = await fx.cliente('Cliente B')
    clientCookie = await signInCookie((await fx.user('cliente', clienteA)).email)
    teamCookie = await signInCookie((await fx.user('equipo')).email)

    await fx.db.insert(documents).values([
      {
        clienteId: clienteA,
        direction: 'team_upload',
        category: 'marca',
        ...file(`${clienteA}/team_upload/marca/logo.txt`),
      },
      {
        clienteId: clienteA,
        direction: 'team_upload',
        category: 'docs',
        visibleToClient: false,
        ...file(`${clienteA}/team_upload/docs/costos-internos.txt`),
      },
    ])
  })

  afterAll(() => fx.cleanup())

  const list = (cookie: string, clienteId: string) =>
    $fetch<{ data: DocumentRow[] }>(`/api/documents?clienteId=${clienteId}`, {
      headers: { Cookie: cookie },
    })
  const register = (cookie: string, body: Record<string, unknown>) =>
    $fetch<{ data: DocumentRow }>('/api/documents', {
      method: 'POST',
      headers: { Cookie: cookie },
      body,
    })

  it('a client lists only the files shared with it', async () => {
    const { data } = await list(clientCookie, clienteA)
    expect(data.map((doc) => doc.fileName)).toEqual(['logo.txt'])
  })

  it('a team member lists team-only files too', async () => {
    const { data } = await list(teamCookie, clienteA)
    expect(data.map((doc) => doc.fileName).sort()).toEqual(['costos-internos.txt', 'logo.txt'])
  })

  it("a client cannot list another client's files", async () => {
    await expect(list(clientCookie, clienteB)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('a client registers its own upload', async () => {
    const { data } = await register(clientCookie, {
      clienteId: clienteA,
      direction: 'client_upload',
      category: 'fotos',
      ...file(`${clienteA}/client_upload/fotos/1-foto.txt`),
    })
    expect(data).toMatchObject({ direction: 'client_upload', fileName: '1-foto.txt' })
  })

  it('a client cannot register a deliverable as if the team had shared it', async () => {
    await expect(
      register(clientCookie, {
        clienteId: clienteA,
        direction: 'team_upload',
        category: 'marca',
        ...file(`${clienteA}/team_upload/marca/falso.txt`),
      })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('a client cannot register a row that points at a team-only file', async () => {
    await expect(
      register(clientCookie, {
        clienteId: clienteA,
        direction: 'client_upload',
        category: 'docs',
        ...file(`${clienteA}/team_upload/docs/costos-internos.txt`),
      })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it("a client cannot register a file for another client's folder", async () => {
    await expect(
      register(clientCookie, {
        clienteId: clienteB,
        direction: 'client_upload',
        category: 'fotos',
        ...file(`${clienteB}/client_upload/fotos/intruso.txt`),
      })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('a client cannot create a file request', async () => {
    await expect(
      register(clientCookie, { clienteId: clienteA, direction: 'client_upload', category: 'datos' })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('a team member shares a deliverable and requests a file', async () => {
    const shared = await register(teamCookie, {
      clienteId: clienteA,
      direction: 'team_upload',
      category: 'entregables',
      ...file(`${clienteA}/team_upload/entregables/2-reporte.txt`),
    })
    expect(shared.data).toMatchObject({ direction: 'team_upload', visibleToClient: true })

    const requested = await register(teamCookie, {
      clienteId: clienteA,
      direction: 'client_upload',
      category: 'accesos',
    })
    expect(requested.data).toMatchObject({ direction: 'client_upload', fileName: null })
  })

  it('a team member cannot file a document under another client folder', async () => {
    await expect(
      register(teamCookie, {
        clienteId: clienteA,
        direction: 'team_upload',
        category: 'marca',
        ...file(`${clienteB}/team_upload/marca/cruzado.txt`),
      })
    ).rejects.toMatchObject({ statusCode: 400 })
  })
})
