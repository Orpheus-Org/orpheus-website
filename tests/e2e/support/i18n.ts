import { readFileSync } from 'node:fs'
import path from 'node:path'

import type EsMessages from '../../../locales/es.json'

/**
 * The app's own copy, so tests locate controls by the text the user sees without
 * hard-coding it: `page.getByRole('link', { name: t('nav.planes') })`. A copy edit in
 * `locales/es.json` then needs no test change, and a renamed key fails the e2e
 * type-check (`yarn test:e2e:types`) instead of silently matching nothing.
 */
type Messages = typeof EsMessages

type Leaf<T, P extends string> = T extends string
  ? P
  : T extends readonly unknown[]
    ? never
    : T extends object
      ? { [K in keyof T & string]: Leaf<T[K], P extends '' ? K : `${P}.${K}`> }[keyof T & string]
      : never

/** Every dotted path in `locales/es.json` that ends in a string. */
export type MessageKey = Leaf<Messages, ''>

const messages = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'locales/es.json'), 'utf8')
) as Record<string, unknown>

function lookup(key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object') return (node as Record<string, unknown>)[part]
    return undefined
  }, messages)
}

/** The Spanish string for `key`, with `{name}` placeholders filled from `params`. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const value = lookup(key)
  if (typeof value !== 'string') {
    throw new Error(`i18n key "${key}" is not a string in locales/es.json`)
  }
  return value.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole
  )
}

/**
 * Anything under `key` that is not a plain string (lists, nested groups), for copy the
 * app renders by iterating.
 */
export function messagesAt<T = unknown>(key: string): T {
  const value = lookup(key)
  if (value === undefined) throw new Error(`i18n path "${key}" does not exist in locales/es.json`)
  return value as T
}

/** A case-insensitive, whitespace-tolerant exact match for an accessible name. */
export function exact(text: string): RegExp {
  const escaped = text
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+')
  return new RegExp(`^\\s*${escaped}\\s*$`, 'i')
}
