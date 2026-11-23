/**
 * Login/activation validation — ported from the mock's `renderAcceso` submit
 * handler (email regex, password length, password-confirm match). The mock's own
 * `S.clientes`/`EQUIPO` correo lookup is NOT ported — that's replaced by a real
 * Supabase Auth call (`signInWithPassword` / `updateUser`) in the pages themselves.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isEmailValid(correo: string): boolean {
  return EMAIL_RE.test(correo.trim())
}

export type ActivationValidation = { kind: 'short' } | { kind: 'mismatch' } | null

export function validarActivacion(password: string, confirmPassword: string): ActivationValidation {
  if (password.length < 8) return { kind: 'short' }
  if (password !== confirmPassword) return { kind: 'mismatch' }
  return null
}
