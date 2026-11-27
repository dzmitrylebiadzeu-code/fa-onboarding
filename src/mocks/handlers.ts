import { delay, http, HttpResponse } from 'msw'
import { addSession, getSessions } from './data'

export const SESSIONS_ENDPOINT = '/api/sessions'

type CreateBody = { title?: unknown; startsAt?: unknown }

export const handlers = [
  http.get(SESSIONS_ENDPOINT, async () => {
    await delay()
    return HttpResponse.json(getSessions())
  }),

  http.post(SESSIONS_ENDPOINT, async ({ request }) => {
    await delay()
    const body = (await request.json()) as CreateBody
    if (typeof body.title !== 'string' || typeof body.startsAt !== 'string') {
      return HttpResponse.json({ message: 'Invalid session payload.' }, { status: 400 })
    }
    const session = addSession({ title: body.title, startsAt: body.startsAt })
    return HttpResponse.json(session, { status: 201 })
  }),
]
