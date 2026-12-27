import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * What exists on disk, read without starting the app: the page routes Nuxt builds from
 * `app/pages` and the ids in the portal's sidebar config. The contract tests hold the
 * site map against these.
 */

const root = process.cwd()

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

/** `[id]` → `:id`, `[[id]]` → `:id?`, `[...slug]` → `:slug(.*)*`, as Nuxt names them. */
function segmentToRoute(segment: string): string {
  return segment
    .replace(/\[\[(\w+)\]\]/g, ':$1?')
    .replace(/\[\.\.\.(\w+)\]/g, ':$1(.*)*')
    .replace(/\[(\w+)\]/g, ':$1')
}

/** Route patterns of every page component under `app/pages`, sorted. */
export function pageRoutes(pagesDir = 'app/pages'): string[] {
  const base = path.resolve(root, pagesDir)
  return walk(base)
    .filter((file) => file.endsWith('.vue'))
    .map((file) => {
      const segments = path
        .relative(base, file)
        .replace(/\.vue$/, '')
        .split(path.sep)
        .filter((segment) => segment !== 'index')
        .map(segmentToRoute)
      return `/${segments.join('/')}`
    })
    .sort()
}

/** True when `pathname` is an instance of the route pattern (`/brief/:step` ← `/brief/contacto`). */
export function matchesRoute(pattern: string, pathname: string): boolean {
  const expression = pattern
    .split('/')
    .map((segment) => {
      if (/^:\w+\(\.\*\)\*$/.test(segment)) return '.*'
      if (/^:\w+\?$/.test(segment)) return '[^/]*'
      if (segment.startsWith(':')) return '[^/]+'
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('/')
  return new RegExp(`^${expression}/?$`).test(pathname)
}

export function readSource(relativePath: string): string {
  return readFileSync(path.resolve(root, relativePath), 'utf8')
}

const ID_LITERAL = /\bid:\s*['"]([\w-]+)['"]/g

/** Every `id: '…'` literal in `source`, in order of appearance, without repeats. */
export function idLiterals(source: string): string[] {
  return [...new Set([...source.matchAll(ID_LITERAL)].map((match) => match[1]!))]
}

/**
 * The ids of one exported array literal (`export const NAME = [ … ]`), or `null` when the
 * file no longer declares it that way, e.g. after the list became a function of the role.
 */
export function idsOfArray(source: string, name: string): string[] | null {
  const declaration = new RegExp(`export const ${name}\\b[^=]*=\\s*\\[([\\s\\S]*?)\\n\\]`)
  const body = source.match(declaration)?.[1]
  return body === undefined ? null : idLiterals(body)
}
