/**
 * Client levels — the prototype's `NIVELES`: a client moves up as it completes
 * what the team asks of it. Derived from data that already exists (the points of
 * its completed tasks); nothing about a level is stored. Level names live in the
 * locale file under `workspace.levels.<id>`.
 */
export const CLIENT_LEVELS = [
  { id: 'anden', min: 0 },
  { id: 'primeraEstacion', min: 100 },
  { id: 'enRuta', min: 250 },
  { id: 'expres', min: 450 },
  { id: 'lineaCompleta', min: 700 },
] as const
export type ClientLevelId = (typeof CLIENT_LEVELS)[number]['id']

/** The highest level whose threshold `points` reaches. */
export function levelFor(points: number): ClientLevelId {
  let level: ClientLevelId = CLIENT_LEVELS[0].id
  for (const candidate of CLIENT_LEVELS) if (points >= candidate.min) level = candidate.id
  return level
}
