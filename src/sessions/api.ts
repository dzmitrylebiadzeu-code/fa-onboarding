import { SESSION_STATUSES, type CreateSessionInput, type Session } from './types'

const SESSIONS_PATH = '/api/sessions'

// Absolute URL: Node's fetch (used in tests) rejects bare relative URLs.
function sessionsUrl(): string {
  return new URL(SESSIONS_PATH, window.location.origin).toString()
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.startsAt === 'string' &&
    SESSION_STATUSES.includes(candidate.status as Session['status'])
  )
}

export async function fetchSessions(signal?: AbortSignal): Promise<Session[]> {
  const response = await fetch(sessionsUrl(), { signal })
  if (!response.ok) {
    throw new Error('Could not load sessions.')
  }
  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isSession)) {
    throw new Error('Received unexpected session data.')
  }
  return data
}

export async function createSession(input: CreateSessionInput): Promise<Session> {
  const response = await fetch(sessionsUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) {
    throw new Error('Could not create the session.')
  }
  const data: unknown = await response.json()
  if (!isSession(data)) {
    throw new Error('Received unexpected session data.')
  }
  return data
}
