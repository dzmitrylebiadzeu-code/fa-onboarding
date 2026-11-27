export const SESSION_STATUSES = ['scheduled', 'completed', 'cancelled'] as const

export type SessionStatus = (typeof SESSION_STATUSES)[number]

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export type Session = {
  id: string
  title: string
  status: SessionStatus
  /** ISO 8601 date-time (UTC). */
  startsAt: string
}

export type CreateSessionInput = {
  title: string
  /** ISO 8601 date-time (UTC). */
  startsAt: string
}

export type StatusFilterValue = 'all' | SessionStatus
