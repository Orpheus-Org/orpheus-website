import { defineApiHandler } from '../lib'
import { requireProfile } from '../utils/auth'

/** Which `profiles` row the current Supabase session resolves to — pages
 * use this to decide whether to render the client workspace or (until the
 * admin panel exists) a placeholder for `equipo`. */
export default defineApiHandler(async (event) => requireProfile(event))
