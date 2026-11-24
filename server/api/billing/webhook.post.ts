import { eq } from 'drizzle-orm'
import type Stripe from 'stripe'

import { useDatabase } from '../../database'
import { clientPlans, invoices, stripeEvents } from '../../database/schema'
import { constructWebhookEvent, defineApiHandler, Errors } from '../../lib'

/**
 * Stripe webhook — keeps `invoices`/`clientPlans` (a synced read cache) in
 * sync with Stripe, the actual billing system. Needs the **raw** body for
 * signature verification, so it bypasses the usual `validateBody` zod
 * helper. `stripeEvents` gives idempotency: a redelivered event is a
 * harmless duplicate-key no-op, never double-processed.
 */
export default defineApiHandler(async (event) => {
  const signature = getHeader(event, 'stripe-signature')
  const rawBody = await readRawBody(event)
  if (!rawBody) throw Errors.badRequest('Missing request body')

  const stripeEvent = constructWebhookEvent(rawBody, signature)

  const db = useDatabase()
  const [existing] = await db
    .select()
    .from(stripeEvents)
    .where(eq(stripeEvents.id, stripeEvent.id))
    .limit(1)
  if (existing) return { received: true, duplicate: true }

  await db.insert(stripeEvents).values({ id: stripeEvent.id, type: stripeEvent.type })

  switch (stripeEvent.type) {
    case 'invoice.paid':
    case 'invoice.payment_failed': {
      const invoice = stripeEvent.data.object as unknown as Stripe.Invoice
      const status = stripeEvent.type === 'invoice.paid' ? 'paid' : 'open'
      await db.update(invoices).set({ status }).where(eq(invoices.stripeInvoiceId, invoice.id))
      break
    }
    case 'customer.subscription.deleted': {
      const subscription = stripeEvent.data.object as unknown as Stripe.Subscription
      await db
        .update(clientPlans)
        .set({ endedAt: new Date() })
        .where(eq(clientPlans.stripeSubscriptionId, subscription.id))
      break
    }
    default:
      break
  }

  return { received: true }
})
