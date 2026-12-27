import { describe, expect, it } from 'vitest'

import { isClientVisibleEvent } from '../server/utils/activity'

/** The client's own portal feed (`GET /api/activity/cliente`) must never surface team-only
 * work: internal task completions or files the team keeps to itself. */
describe('isClientVisibleEvent', () => {
  it('always shows resolved approvals (the client made that decision)', () => {
    expect(
      isClientVisibleEvent({
        eventType: 'approval.resolved',
        payload: { title: 'Paleta', status: 'approved' },
      })
    ).toBe(true)
  })

  it('shows task and document events only when marked visible to the client', () => {
    expect(
      isClientVisibleEvent({
        eventType: 'task.completed',
        payload: { title: 'Sube tu logo', visibleToClient: true },
      })
    ).toBe(true)
    expect(
      isClientVisibleEvent({
        eventType: 'task.completed',
        payload: { title: 'Propuesta interna', visibleToClient: false },
      })
    ).toBe(false)
    expect(
      isClientVisibleEvent({
        eventType: 'document.uploaded',
        payload: { fileName: 'crudos.mp4', visibleToClient: false },
      })
    ).toBe(false)
  })

  it('treats rows written before the flag existed as team-only', () => {
    expect(
      isClientVisibleEvent({ eventType: 'task.completed', payload: { title: 'Antigua' } })
    ).toBe(false)
    expect(isClientVisibleEvent({ eventType: 'document.uploaded', payload: null })).toBe(false)
  })
})
