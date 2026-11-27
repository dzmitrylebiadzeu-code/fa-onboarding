import { useEffect, useState } from 'react'
import { fetchSessions } from './api'
import { CreateSessionForm } from './CreateSessionForm'
import { SessionList } from './SessionList'
import { StatusFilter } from './StatusFilter'
import type { Session, StatusFilterValue } from './types'
import './sessions.css'

type LoadStatus = 'loading' | 'error' | 'success'

export function SessionsWorkspace() {
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading')
  const [reloadKey, setReloadKey] = useState(0)
  const [sessions, setSessions] = useState<Session[]>([])
  const [filter, setFilter] = useState<StatusFilterValue>('all')
  const [isFormOpen, setIsFormOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchSessions(controller.signal)
      .then((loaded) => {
        setSessions(loaded)
        setLoadStatus('success')
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setLoadStatus('error')
      })
    return () => controller.abort()
  }, [reloadKey])

  function handleRetry() {
    setLoadStatus('loading')
    setReloadKey((key) => key + 1)
  }

  function handleCreated(session: Session) {
    setSessions((current) => [...current, session])
    // Keep the new session visible when the active filter would hide it.
    setFilter((current) => (current === 'all' || current === session.status ? current : 'all'))
    setIsFormOpen(false)
  }

  if (loadStatus === 'loading') {
    return (
      <p className="sessions-status" role="status">
        Loading sessions…
      </p>
    )
  }

  if (loadStatus === 'error') {
    return (
      <div className="sessions-error" role="alert">
        <p>We couldn’t load sessions. Check your connection and try again.</p>
        <button type="button" onClick={handleRetry}>
          Retry
        </button>
      </div>
    )
  }

  const visibleSessions =
    filter === 'all' ? sessions : sessions.filter((session) => session.status === filter)

  return (
    <div className="sessions-workspace">
      <div className="sessions-toolbar">
        <StatusFilter value={filter} onChange={setFilter} />
        {isFormOpen ? null : (
          <button type="button" onClick={() => setIsFormOpen(true)}>
            New session
          </button>
        )}
      </div>

      {isFormOpen ? (
        <CreateSessionForm onCreated={handleCreated} onCancel={() => setIsFormOpen(false)} />
      ) : null}

      {visibleSessions.length > 0 ? (
        <SessionList sessions={visibleSessions} />
      ) : (
        <p className="sessions-status" role="status">
          {sessions.length === 0 ? 'No sessions yet.' : 'No sessions with this status.'}
        </p>
      )}
    </div>
  )
}
