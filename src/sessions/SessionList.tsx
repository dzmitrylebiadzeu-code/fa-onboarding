import { SESSION_STATUS_LABELS, type Session } from './types'

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

type SessionListProps = {
  sessions: Session[]
}

export function SessionList({ sessions }: SessionListProps) {
  return (
    <ul className="sessions-list" aria-label="Sessions">
      {sessions.map((session) => (
        <li key={session.id} className="sessions-item">
          <span className="sessions-item-title">{session.title}</span>
          <span className={`sessions-item-status sessions-item-status--${session.status}`}>
            {SESSION_STATUS_LABELS[session.status]}
          </span>
          <time className="sessions-item-date" dateTime={session.startsAt}>
            {dateTimeFormat.format(new Date(session.startsAt))}
          </time>
        </li>
      ))}
    </ul>
  )
}
