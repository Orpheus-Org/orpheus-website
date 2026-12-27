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
    expect(nav.groups).toEqual([{ id: 'cuenta', items: [{ id: 'brief' }, { id: 'facturacion' }] }])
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
  it('gives project managers clients, modules and invitations', () => {
    for (const role of ['direccion', 'desarrollo'] as const)
      expect(navIds(teamNav(role))).toEqual(['espacio', 'clientes', 'modulos', 'invitar'])
  })

  it('keeps sales and production out of client management', () => {
    for (const role of ['produccion', 'ventas'] as const)
      expect(navIds(teamNav(role))).toEqual(['espacio'])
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
