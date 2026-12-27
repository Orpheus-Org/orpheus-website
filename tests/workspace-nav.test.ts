import { describe, expect, it } from 'vitest'

import {
  clientNav,
  navIds,
  OPTIONAL_MODULES,
  SHIPPED_OPTIONAL_MODULES,
  TEAM_ROLES,
  teamNav,
} from '../app/config/workspaceNav'

describe('clientNav', () => {
  it('gives every client the base sections, with the account ones grouped', () => {
    const nav = clientNav()
    expect(nav.items.map((i) => i.id)).toEqual(['inicio', 'progreso', 'entregables', 'solicitudes'])
    expect(nav.groups).toEqual([
      {
        id: 'cuenta',
        items: [{ id: 'reportes' }, { id: 'soporte' }, { id: 'brief' }, { id: 'facturacion' }],
      },
    ])
  })

  it('shows an optional module only when it is on for the client and its view exists', () => {
    const all = navIds(clientNav([...OPTIONAL_MODULES]))
    for (const id of OPTIONAL_MODULES)
      expect(all.includes(id)).toBe(SHIPPED_OPTIONAL_MODULES.includes(id))
    // Off for the client: never there, shipped or not.
    for (const id of OPTIONAL_MODULES) expect(navIds(clientNav([]))).not.toContain(id)
  })

  it('ignores ids it does not know', () => {
    expect(navIds(clientNav(['cobranza', 'espacio']))).toEqual(navIds(clientNav()))
  })
})

describe('teamNav', () => {
  it('gives project managers the board, clients, modules, approvals, invitations and documents', () => {
    const managing = [
      'espacio',
      'tablero',
      'clientes',
      'modulos',
      'aprobaciones',
      'invitar',
      'documentos',
    ]
    expect(navIds(teamNav('desarrollo'))).toEqual(managing)
    expect(navIds(teamNav('direccion')).slice(0, managing.length)).toEqual(managing)
  })

  it('gives collections and closure to Dirección alone', () => {
    // After it come only the two sales sections Dirección also sees; content
    // and production's sit in a group of their own.
    expect(
      teamNav('direccion')
        .items.map((item) => item.id)
        .slice(-3)
    ).toEqual(['cobranza', 'pipeline', 'comisiones'])
    for (const role of ['desarrollo', 'produccion', 'ventas'] as const)
      expect(navIds(teamNav(role))).not.toContain('cobranza')
  })

  it('gives production the board, approvals and documents, but no client management', () => {
    const ids = navIds(teamNav('produccion'))
    expect(ids).toEqual(
      expect.arrayContaining(['espacio', 'tablero', 'aprobaciones', 'documentos'])
    )
    for (const id of ['clientes', 'modulos', 'invitar', 'cobranza'])
      expect(ids, id).not.toContain(id)
  })

  it('gives sales its own workspace and none of the project sections', () => {
    expect(navIds(teamNav('ventas'))).toEqual([
      'espacio',
      'pipeline',
      'briefs',
      'agenda',
      'tarifas',
      'comisiones',
    ])
  })

  it('gives a missing role the smallest sidebar, and every role its desk', () => {
    expect(navIds(teamNav(null))).toEqual(['espacio'])
    for (const role of TEAM_ROLES) expect(navIds(teamNav(role))).toContain('espacio')
  })

  it('never offers a team section to a client', () => {
    const client = navIds(clientNav([...OPTIONAL_MODULES]))
    for (const id of ['clientes', 'modulos', 'invitar']) expect(client).not.toContain(id)
  })
})
