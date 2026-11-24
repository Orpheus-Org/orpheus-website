import { randomUUID } from 'node:crypto'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { useDatabase } from '../server/database'
import { clientes, clientPlans, invoices, stripeEvents } from '../server/database/schema'

/**
 * Billing webhook — no STRIPE_WEBHOOK_SECRET in the test env, so
 * `constructWebhookEvent` (server/lib/stripe.ts) skips signature
 * verification and parses the posted body directly. Needs a real
 * DATABASE_URL to assert against.
 */
describe('POST /api/billing/webhook', async () => {
  await setup({ server: true })

  const db = useDatabase()
  const clienteId = randomUUID()

  beforeAll(async () => {
    await db.insert(clientes).values({
      id: clienteId,
      empresa: 'Webhook Test Co',
      contacto: 'Test Contact',
      correo: `webhook-test-${clienteId}@example.com`,
      iniciales: 'WT',
      tipo: 'marketing',
      linea: 1,
    })
  })

  afterAll(async () => {
    await db.delete(clientes).where(eq(clientes.id, clienteId))
  })

  it('marks a matching invoice paid, and ignores a redelivered event', async () => {
    const stripeInvoiceId = `in_test_${randomUUID()}`
    await db.insert(invoices).values({
      clienteId,
      stripeInvoiceId,
      concept: 'Test invoice',
      subtotal: 10000,
      status: 'open',
    })

    const eventId = `evt_test_${randomUUID()}`
    const body = { id: eventId, type: 'invoice.paid', data: { object: { id: stripeInvoiceId } } }

    const response = await $fetch('/api/billing/webhook', { method: 'POST', body })
    expect(response).toMatchObject({ data: { received: true } })

    const [updated] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.stripeInvoiceId, stripeInvoiceId))
    expect(updated?.status).toBe('paid')

    const replay = await $fetch('/api/billing/webhook', { method: 'POST', body })
    expect(replay).toMatchObject({ data: { received: true, duplicate: true } })

    await db.delete(stripeEvents).where(eq(stripeEvents.id, eventId))
    await db.delete(invoices).where(eq(invoices.stripeInvoiceId, stripeInvoiceId))
  })

  it('ends a matching client plan on subscription deletion', async () => {
    const stripeSubscriptionId = `sub_test_${randomUUID()}`
    await db.insert(clientPlans).values({
      clienteId,
      type: 'membership',
      name: 'Test plan',
      stripeSubscriptionId,
      startedAt: new Date(),
    })

    const eventId = `evt_test_${randomUUID()}`
    await $fetch('/api/billing/webhook', {
      method: 'POST',
      body: {
        id: eventId,
        type: 'customer.subscription.deleted',
        data: { object: { id: stripeSubscriptionId } },
      },
    })

    const [updated] = await db
      .select()
      .from(clientPlans)
      .where(eq(clientPlans.stripeSubscriptionId, stripeSubscriptionId))
    expect(updated?.endedAt).not.toBeNull()

    await db.delete(stripeEvents).where(eq(stripeEvents.id, eventId))
    await db.delete(clientPlans).where(eq(clientPlans.stripeSubscriptionId, stripeSubscriptionId))
  })
})
