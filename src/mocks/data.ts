import type { Session } from '../sessions/types'

const DAY_MS = 24 * 60 * 60 * 1000

function daysFromNow(days: number, hour: number): string {
  const date = new Date(Date.now() + days * DAY_MS)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

function createSeed(): Session[] {
  return [
    { id: 's-1', title: 'React fundamentals', status: 'completed', startsAt: daysFromNow(-7, 10) },
    { id: 's-2', title: 'TypeScript for teams', status: 'scheduled', startsAt: daysFromNow(3, 14) },
    { id: 's-3', title: 'Accessibility basics', status: 'cancelled', startsAt: daysFromNow(5, 11) },
    { id: 's-4', title: 'Testing user flows', status: 'scheduled', startsAt: daysFromNow(10, 9) },
  ]
}

let sessions: Session[] = createSeed()
let nextId = sessions.length + 1

export function getSessions(): Session[] {
  return sessions
}

export function addSession(input: Pick<Session, 'title' | 'startsAt'>): Session {
  const session: Session = {
    id: `s-${nextId++}`,
    title: input.title,
    startsAt: input.startsAt,
    status: 'scheduled',
  }
  sessions = [...sessions, session]
  return session
}

/** Restores the seed data. Used between tests. */
export function resetSessions(): void {
  sessions = createSeed()
  nextId = sessions.length + 1
}
