export type SessionFormValues = {
  title: string
  /** Value of a `datetime-local` input: `YYYY-MM-DDTHH:mm`, local time. */
  startsAt: string
}

export type SessionFormErrors = Partial<Record<keyof SessionFormValues, string>>

export const TITLE_MIN_LENGTH = 3
export const TITLE_MAX_LENGTH = 80

export function validateTitle(title: string): string | undefined {
  const trimmed = title.trim()
  if (trimmed.length === 0) return 'Title is required.'
  if (trimmed.length < TITLE_MIN_LENGTH || trimmed.length > TITLE_MAX_LENGTH) {
    return `Title must be ${TITLE_MIN_LENGTH}–${TITLE_MAX_LENGTH} characters.`
  }
  return undefined
}

export function validateStartsAt(startsAt: string, now: Date): string | undefined {
  if (startsAt.trim() === '') return 'Start date and time are required.'
  const date = new Date(startsAt)
  if (Number.isNaN(date.getTime())) return 'Enter a valid date and time.'
  if (date.getTime() <= now.getTime()) return 'Start time must be in the future.'
  return undefined
}

export function validateSessionForm(values: SessionFormValues, now: Date): SessionFormErrors {
  const errors: SessionFormErrors = {}
  const titleError = validateTitle(values.title)
  const startsAtError = validateStartsAt(values.startsAt, now)
  if (titleError) errors.title = titleError
  if (startsAtError) errors.startsAt = startsAtError
  return errors
}
