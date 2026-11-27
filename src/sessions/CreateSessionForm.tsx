import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { createSession } from './api'
import type { Session } from './types'
import {
  validateSessionForm,
  validateStartsAt,
  validateTitle,
  type SessionFormErrors,
  type SessionFormValues,
} from './validation'

type CreateSessionFormProps = {
  onCreated: (session: Session) => void
  onCancel: () => void
}

const INITIAL_VALUES: SessionFormValues = { title: '', startsAt: '' }

export function CreateSessionForm({ onCreated, onCancel }: CreateSessionFormProps) {
  const [values, setValues] = useState<SessionFormValues>(INITIAL_VALUES)
  const [errors, setErrors] = useState<SessionFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const inFlight = useRef(false)
  const titleRef = useRef<HTMLInputElement>(null)
  const startsAtRef = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const field = event.target.name as keyof SessionFormValues
    const value = event.target.value
    setValues((current) => ({ ...current, [field]: value }))
    // Re-check only fields that already show an error, so messages clear once fixed.
    setErrors((current) => {
      if (!current[field]) return current
      const fieldError =
        field === 'title' ? validateTitle(value) : validateStartsAt(value, new Date())
      return { ...current, [field]: fieldError }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return

    const nextErrors = validateSessionForm(values, new Date())
    setErrors(nextErrors)
    setSubmitError(null)
    if (nextErrors.title) {
      titleRef.current?.focus()
      return
    }
    if (nextErrors.startsAt) {
      startsAtRef.current?.focus()
      return
    }

    inFlight.current = true
    setIsSubmitting(true)
    try {
      const session = await createSession({
        title: values.title.trim(),
        startsAt: new Date(values.startsAt).toISOString(),
      })
      onCreated(session)
    } catch {
      setSubmitError('Could not create the session. Please try again.')
    } finally {
      inFlight.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <form className="sessions-form" aria-label="New session" noValidate onSubmit={handleSubmit}>
      <div className="sessions-field">
        <label htmlFor="session-title">Title</label>
        <input
          ref={titleRef}
          id="session-title"
          name="title"
          type="text"
          autoComplete="off"
          value={values.title}
          onChange={handleChange}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'session-title-error' : undefined}
        />
        {errors.title ? (
          <p id="session-title-error" className="sessions-field-error">
            {errors.title}
          </p>
        ) : null}
      </div>

      <div className="sessions-field">
        <label htmlFor="session-starts-at">Start date and time</label>
        <input
          ref={startsAtRef}
          id="session-starts-at"
          name="startsAt"
          type="datetime-local"
          value={values.startsAt}
          onChange={handleChange}
          aria-invalid={errors.startsAt ? true : undefined}
          aria-describedby={errors.startsAt ? 'session-starts-at-error' : undefined}
        />
        {errors.startsAt ? (
          <p id="session-starts-at-error" className="sessions-field-error">
            {errors.startsAt}
          </p>
        ) : null}
      </div>

      {submitError ? (
        <p className="sessions-form-error" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="sessions-form-actions">
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating…' : 'Create session'}
        </button>
        {/* Disabled while saving so a pending request can't create a session after the user cancels. */}
        <button type="button" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </button>
      </div>
    </form>
  )
}
