import { afterEach, describe, expect, it, vi } from 'vitest'

const { database, createClientMock } = vi.hoisted(() => {
  const database = { users: [], sessions: [] }
  const createClientMock = vi.fn(() => ({
    from(table) {
      let filter
      const query = {
        select() {
          return query
        },
        insert(record) {
          if (table === 'app_users') {
            const user = { ...record, id: `user-${database.users.length + 1}` }
            database.users.push(user)
            return {
              select() {
                return {
                  single: async () => ({ data: user, error: null }),
                }
              },
            }
          }

          if (table === 'app_sessions') {
            database.sessions.push(record)
            return Promise.resolve({ error: null })
          }

          throw new Error(`Unexpected table: ${table}`)
        },
        eq(column, value) {
          filter = [column, value]
          return query
        },
        maybeSingle: async () => ({
          data: database.users.find((user) => user[filter[0]] === filter[1]) ?? null,
          error: null,
        }),
      }
      return query
    },
  }))

  return { database, createClientMock }
})

vi.mock('@supabase/supabase-js', () => ({ createClient: createClientMock }))

import { createAppServer } from './index.js'

describe('application HTTP API', () => {
  let server
  let baseUrl

  afterEach(async () => {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve())
      })
    }
  })

  it('serves a health check and validates login requests before querying the database', async () => {
    server = createAppServer()
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    baseUrl = `http://127.0.0.1:${server.address().port}`

    const health = await fetch(`${baseUrl}/api/health`)
    expect(health.status).toBe(200)
    await expect(health.json()).resolves.toEqual({ status: 'ok' })

    const blockedOrigin = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://untrusted.example' },
    })
    expect(blockedOrigin.status).toBe(403)

    const login = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'test-user', password: 'short' }),
    })
    expect(login.status).toBe(400)
    await expect(login.json()).resolves.toMatchObject({
      error: 'Username/email and password are required',
    })
  })

  it('creates app_users on signup and checks that table on login without Supabase Auth', async () => {
    database.users.length = 0
    database.sessions.length = 0
    process.env.SUPABASE_URL = 'https://test.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-server-key'

    server = createAppServer()
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    baseUrl = `http://127.0.0.1:${server.address().port}`

    const signup = await fetch(`${baseUrl}/api/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'test-user',
        email: 'test@example.com',
        password: 'correct horse battery staple',
      }),
    })
    expect(signup.status).toBe(201)
    const signupResult = await signup.json()
    expect(signupResult.user).toMatchObject({
      username: 'test-user',
      email: 'test@example.com',
    })
    expect(signupResult.session).toBeUndefined()
    expect(database.sessions).toHaveLength(0)
    expect(database.users).toHaveLength(1)
    expect(database.users[0].password_hash).toMatch(/^pbkdf2_sha256\$210000\$/)
    expect(database.users[0].password_hash).not.toBe('correct horse battery staple')

    const login = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'test-user',
        password: 'correct horse battery staple',
      }),
    })
    expect(login.status).toBe(200)
    const loginResult = await login.json()
    expect(loginResult.session.user).toMatchObject({
      id: database.users[0].id,
      username: 'test-user',
    })
    expect(database.sessions).toHaveLength(1)
    expect(createClientMock).toHaveBeenCalledWith(
      'https://test.supabase.co',
      'test-server-key',
      expect.any(Object),
    )
  })
})
