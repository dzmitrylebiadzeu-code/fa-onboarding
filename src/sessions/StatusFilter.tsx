import { SESSION_STATUSES, SESSION_STATUS_LABELS, type StatusFilterValue } from './types'

type StatusFilterProps = {
  value: StatusFilterValue
  onChange: (value: StatusFilterValue) => void
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div className="sessions-filter">
      <label htmlFor="session-status-filter">Status</label>
      <select
        id="session-status-filter"
        name="status"
        value={value}
        onChange={(event) => onChange(event.target.value as StatusFilterValue)}
      >
        <option value="all">All</option>
        {SESSION_STATUSES.map((status) => (
          <option key={status} value={status}>
            {SESSION_STATUS_LABELS[status]}
          </option>
        ))}
      </select>
    </div>
  )
}
