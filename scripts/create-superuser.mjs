import { createClient } from '@supabase/supabase-js'
import { pbkdf2Sync, randomBytes } from 'node:crypto'

const supabaseUrl = process.env.SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
const email = process.env.SUPERUSER_EMAIL || 'superuser@mail.com'
const password = process.env.SUPERUSER_PASSWORD
const username = (process.env.SUPERUSER_USERNAME || email.split('@')[0]).trim().toLowerCase()
const passwordIterations = 210_000

if (!supabaseUrl) {
  throw new Error('Set SUPABASE_URL before creating the superuser.')
}

if (!secretKey) {
  throw new Error('Set SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY before creating the superuser.')
}

if (!password || password.length < 6) {
  throw new Error('Set SUPERUSER_PASSWORD to a password with at least 6 characters.')
}

if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)) {
  throw new Error('Set SUPERUSER_USERNAME to a valid 3-32 character username.')
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
})

const salt = randomBytes(16)
const passwordHash = pbkdf2Sync(password, salt, passwordIterations, 32, 'sha256')
const encodedPasswordHash = [
  'pbkdf2_sha256',
  passwordIterations,
  salt.toString('base64'),
  passwordHash.toString('base64'),
].join('$')
const { data, error } = await supabase
  .from('app_users')
  .insert({
    username,
    email: email.trim().toLowerCase(),
    display_name: username,
    password_hash: encodedPasswordHash,
  })
  .select('id')
  .single()

if (error) throw error
if (!data) throw new Error('Supabase did not return the created app user.')

console.log(`Created app superuser: ${username} (${email})`)
