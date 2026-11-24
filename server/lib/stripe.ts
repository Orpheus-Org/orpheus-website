/**
 * Stripe wrapper — billing (see server/database/schema.ts's `invoices`/
 * `clientPlans`/`stripeEvents`). Every `server/api/billing/*` route calls
 * through the `stripe` export below, never the SDK directly, so dropping a
 * real `STRIPE_SECRET_KEY` into `.env` later changes behavior with zero code
 * changes anywhere else.
 */
import Stripe from 'stripe'

import { env } from '../env'

/**
 * Minimal surface of the Stripe SDK this app actually calls. Keeping this
 * narrow (instead of typing against the full `Stripe` class) is what lets
 * the mock below stand in for a real `Stripe` instance with no conditional
 * branches anywhere else in the codebase.
 */
export interface StripeClient {
  customers: {
    create(params: Stripe.CustomerCreateParams): Promise<Stripe.Customer>
  }
  subscriptions: {
    create(params: Stripe.SubscriptionCreateParams): Promise<Stripe.Subscription>
  }
  paymentIntents: {
    create(params: Stripe.PaymentIntentCreateParams): Promise<Stripe.PaymentIntent>
  }
  invoices: {
    list(params: Stripe.InvoiceListParams): Promise<Stripe.ApiList<Stripe.Invoice>>
  }
  webhooks: {
    constructEvent(payload: string | Buffer, signature: string, secret: string): Stripe.Event
  }
}

let mockIdCounter = 0
function nextMockId(prefix: string): string {
  mockIdCounter += 1
  return `${prefix}_mock_${mockIdCounter}`
}

/**
 * Stand-in for the real SDK when `STRIPE_SECRET_KEY` is unset (dev/test) — no
 * network calls, deterministic `_mock` ids, just enough shape for
 * `billing/*` routes to run end-to-end without real credentials.
 */
function createMockStripeClient(): StripeClient {
  return {
    customers: {
      async create(params) {
        return {
          id: nextMockId('cus'),
          object: 'customer',
          email: params.email ?? null,
          name: params.name ?? null,
        } as Stripe.Customer
      },
    },
    subscriptions: {
      async create(params) {
        const now = Math.floor(Date.now() / 1000)
        return {
          id: nextMockId('sub'),
          object: 'subscription',
          customer: params.customer,
          status: 'active',
          items: {
            object: 'list',
            data: [{ current_period_start: now, current_period_end: now + 30 * 24 * 60 * 60 }],
            has_more: false,
            url: '/v1/subscription_items',
          },
        } as unknown as Stripe.Subscription
      },
    },
    paymentIntents: {
      async create(params) {
        return {
          id: nextMockId('pi'),
          object: 'payment_intent',
          amount: params.amount,
          currency: params.currency,
          status: 'succeeded',
          client_secret: nextMockId('pi_secret'),
        } as unknown as Stripe.PaymentIntent
      },
    },
    invoices: {
      async list() {
        return {
          object: 'list',
          data: [],
          has_more: false,
          url: '/v1/invoices',
        } as Stripe.ApiList<Stripe.Invoice>
      },
    },
    webhooks: {
      // No signature to check without a real secret — parse the body as-is so
      // e2e tests can POST a fake event directly (see `constructWebhookEvent`,
      // which is what actually decides whether verification runs).
      constructEvent(payload) {
        const body = typeof payload === 'string' ? payload : payload.toString('utf8')
        return JSON.parse(body) as Stripe.Event
      },
    },
  }
}

export const stripe: StripeClient = env.STRIPE_SECRET_KEY
  ? (new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: '2026-11-18.endive',
    }) as unknown as StripeClient)
  : createMockStripeClient()

/**
 * Verifies a webhook's signature when `STRIPE_WEBHOOK_SECRET` is configured;
 * otherwise logs that it's skipping verification and parses the raw body
 * directly, so e2e tests can POST a fake event without a real signature.
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string | undefined
): Stripe.Event {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    console.warn('[stripe] STRIPE_WEBHOOK_SECRET unset — skipping webhook signature verification')
    const body = typeof payload === 'string' ? payload : payload.toString('utf8')
    return JSON.parse(body) as Stripe.Event
  }
  return stripe.webhooks.constructEvent(payload, signature ?? '', env.STRIPE_WEBHOOK_SECRET)
}
