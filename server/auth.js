import { createHash, pbkdf2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const PASSWORD_ITERATIONS = 210_000
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000
const deriveKey = promisify(pbkdf2)

export const DUMMY_PASSWORD_HASH =
  'pbkdf2_sha256$210000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = await deriveKey(password, salt, PASSWORD_ITERATIONS, 32, 'sha256')
  return `pbkdf2_sha256$${PASSWORD_ITERATIONS}$${salt.toString('base64')}$${hash.toString('base64')}`
}

export async function verifyPassword(password, encodedHash) {
  const match = typeof encodedHash === 'string'
    ? encodedHash.match(/^pbkdf2_sha256\$210000\$([A-Za-z0-9+/]{22}==)\$([A-Za-z0-9+/]{43}=)$/)
    : null
  if (!match) return false

  const salt = Buffer.from(match[1], 'base64')
  const expected = Buffer.from(match[2], 'base64')
  const actual = await deriveKey(password, salt, PASSWORD_ITERATIONS, 32, 'sha256')
  return timingSafeEqual(actual, expected)
}

export function createSessionToken() {
  return randomBytes(32).toString('hex')
}

export function hashSessionToken(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function getSessionExpiry() {
  return new Date(Date.now() + SESSION_LIFETIME_MS).toISOString()
}
