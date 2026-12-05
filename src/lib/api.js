import { clearStoredSessionToken } from './auth-session'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '') || ''

export async function invokeApi(route, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_BASE_URL}/api${route}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    })
  } catch (error) {
    throw new Error(`Could not reach the application server: ${error.message}`)
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new Error(`The application server returned an invalid response (${response.status})`)
  }

  if (!response.ok) {
    if (token && response.status === 401) {
      clearStoredSessionToken()
      window.dispatchEvent(new Event('mini-erp:session-expired'))
    }
    throw new Error(data.error || `Request failed (${response.status})`)
  }

  return data
}
