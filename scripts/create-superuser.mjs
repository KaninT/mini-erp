import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
const email = process.env.SUPERUSER_EMAIL || 'superuser@mail.com'
const password = process.env.SUPERUSER_PASSWORD

if (!supabaseUrl) {
  throw new Error('Set SUPABASE_URL before creating the superuser.')
}

if (!secretKey) {
  throw new Error('Set SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY before creating the superuser.')
}

if (!password || password.length < 6) {
  throw new Error('Set SUPERUSER_PASSWORD to a password with at least 6 characters.')
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
})

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
})

if (error) throw error
if (!data.user) throw new Error('Supabase did not return the created user.')

console.log(`Created confirmed superuser account: ${data.user.email}`)
