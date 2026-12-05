import { describe, expect, it } from 'vitest'
import {
  createSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './auth.js'

describe('application password and session credentials', () => {
  it('hashes passwords in the same format as existing app user records', async () => {
    const encodedHash = await hashPassword('correct horse battery staple')

    expect(encodedHash).toMatch(/^pbkdf2_sha256\$210000\$/)
    await expect(verifyPassword('correct horse battery staple', encodedHash)).resolves.toBe(true)
    await expect(verifyPassword('wrong password', encodedHash)).resolves.toBe(false)
    await expect(verifyPassword('anything', 'invalid-hash')).resolves.toBe(false)
  })

  it('creates high-entropy bearer tokens and stores only their digest', () => {
    const token = createSessionToken()

    expect(token).toMatch(/^[a-f0-9]{64}$/)
    expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/)
    expect(hashSessionToken(token)).not.toBe(token)
  })
})
