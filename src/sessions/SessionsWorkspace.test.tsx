import { fireEvent, getDefaultNormalizer, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSIONS_ENDPOINT } from '../mocks/handlers'
import { server } from '../mocks/node'
import { SessionsWorkspace } from './SessionsWorkspace'

/** `datetime-local` value (local time) for tomorrow at 10:30. */
function tomorrowLocalValue(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T10:30`
}

async function renderLoaded() {
  const user = userEvent.setup()
  render(<SessionsWorkspace />)
  const list = await screen.findByRole('list', { name: 'Sessions' })
  return { user, list }
}

describe('SessionsWorkspace', () => {
  it('creates a session and shows it in the list', async () => {
    const { user } = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'New session' }))
    const form = screen.getByRole('form', { name: 'New session' })
    await user.type(within(form).getByLabelText('Title'), '  Onboarding workshop  ')
    // user-event cannot type into datetime-local in jsdom; set the value directly.
    fireEvent.change(within(form).getByLabelText('Start date and time'), {
      target: { value: tomorrowLocalValue() },
    })
    await user.click(within(form).getByRole('button', { name: 'Create session' }))

    const list = screen.getByRole('list', { name: 'Sessions' })
    // Exact match (no default trimming) proves the title was sent trimmed (CRT-5);
    // the mock echoes the submitted title back.
    const titleEl = await within(list).findByText('Onboarding workshop', {
      normalizer: getDefaultNormalizer({ trim: false, collapseWhitespace: false }),
    })
    const item = titleEl.closest('li')
    expect(item).not.toBeNull()
    expect(within(item as HTMLElement).getByText('Scheduled')).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: 'New session' })).not.toBeInTheDocument()
  })

  it('disables Cancel while the create request is pending', async () => {
    let releaseRequest!: () => void
    const requestReleased = new Promise<void>((resolve) => {
      releaseRequest = resolve
    })
    server.use(
      http.post(
        SESSIONS_ENDPOINT,
        async () => {
          await requestReleased
          return HttpResponse.json(
            {
              id: 's-held',
              title: 'Held session',
              status: 'scheduled',
              startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            },
            { status: 201 },
          )
        },
        { once: true },
      ),
    )
    const { user } = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'New session' }))
    const form = screen.getByRole('form', { name: 'New session' })
    await user.type(within(form).getByLabelText('Title'), 'Held session')
    fireEvent.change(within(form).getByLabelText('Start date and time'), {
      target: { value: tomorrowLocalValue() },
    })
    await user.click(within(form).getByRole('button', { name: 'Create session' }))

    expect(await within(form).findByRole('button', { name: 'Creating…' })).toBeDisabled()
    expect(within(form).getByRole('button', { name: 'Cancel' })).toBeDisabled()

    releaseRequest()
    const list = screen.getByRole('list', { name: 'Sessions' })
    expect(await within(list).findByText('Held session')).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: 'New session' })).not.toBeInTheDocument()
  })

  it('filters sessions by status', async () => {
    const { user, list } = await renderLoaded()
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)

    const filter = screen.getByLabelText('Status')
    expect(filter).toHaveValue('all')

    await user.selectOptions(filter, 'completed')
    const filtered = screen.getByRole('list', { name: 'Sessions' })
    expect(within(filtered).getAllByRole('listitem')).toHaveLength(1)
    expect(within(filtered).getByText('React fundamentals')).toBeInTheDocument()

    await user.selectOptions(filter, 'all')
    expect(within(screen.getByRole('list', { name: 'Sessions' })).getAllByRole('listitem')).toHaveLength(4)
  })

  it('shows an error when loading fails and recovers on retry', async () => {
    server.use(
      http.get(SESSIONS_ENDPOINT, () => HttpResponse.json({ message: 'Server error' }, { status: 500 }), {
        once: true,
      }),
    )
    const user = userEvent.setup()
    render(<SessionsWorkspace />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('couldn’t load sessions')

    await user.click(within(alert).getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('list', { name: 'Sessions' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
