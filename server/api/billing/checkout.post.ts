import { eq } from 'drizzle-orm'
import { z } from 'zod'

import { useDatabase } from '../../database'
import { clientes, clientPlans, planType } from '../../database/schema'
import { defineApiHandler, Errors, stripe } from '../../lib'
import { requireClienteAccess, requireEquipo, requireProfile } from '../../utils/auth'
import { validateBody } from '../../utils/validation'

/**
 * Starts billing for a cliente — a recurring Stripe Subscription for a
 * `membership` plan, or a one-off PaymentIntent for a `project` plan. Team
 * only: this is the team setting up what a client is being billed for, not
 * a self-serve checkout page. Runs against the mock Stripe client (see
 * server/lib/stripe.ts) until `STRIPE_SECRET_KEY` is configured.
 */
const bodySchema = z.object({
  clienteId: z.string().uuid(),
  type: z.enum(planType.enumValues),
  name: z.string().min(1),
  detail: z.string().optional(),
  priceId: z.string().min(1).optional(),
  amount: z.number().int().positive().optional(),
  currency: z.string().default('mxn'),
})

export default defineApiHandler(async (event) => {
  const profile = await requireProfile(event)
  requireEquipo(profile)
  const body = await validateBody(event, bodySchema)
  requireClienteAccess(profile, body.clienteId)

  const db = useDatabase()
  const [cliente] = await db.select().from(clientes).where(eq(clientes.id, body.clienteId)).limit(1)
  if (!cliente) throw Errors.notFound('Cliente not found')

  let stripeCustomerId = cliente.stripeCustomerId
  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({ email: cliente.correo, name: cliente.empresa })
    stripeCustomerId = customer.id
    await db.update(clientes).set({ stripeCustomerId }).where(eq(clientes.id, cliente.id))
  }

  if (body.type === 'membership') {
    if (!body.priceId) throw Errors.badRequest('priceId is required for a membership plan')

    const subscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: body.priceId }],
    })
    const item = subscription.items.data[0]

    const [plan] = await db
      .insert(clientPlans)
      .values({
        clienteId: body.clienteId,
        type: 'membership',
        name: body.name,
        detail: body.detail,
        stripeSubscriptionId: subscription.id,
        startedAt: item ? new Date(item.current_period_start * 1000) : new Date(),
        renewsAt: item ? new Date(item.current_period_end * 1000) : null,
      })
      .returning()
    return plan
  }

  if (!body.amount) throw Errors.badRequest('amount is required for a project plan')
  await stripe.paymentIntents.create({
    customer: stripeCustomerId,
    amount: body.amount,
    currency: body.currency,
  })

  const [plan] = await db
    .insert(clientPlans)
    .values({
      clienteId: body.clienteId,
      type: 'project',
      name: body.name,
      detail: body.detail,
      startedAt: new Date(),
    })
    .returning()
  return plan
})
