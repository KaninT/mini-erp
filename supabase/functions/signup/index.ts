import { createClient } from 'npm:@supabase/supabase-js@2.78.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function getKey(legacyName: string, keySetName: string) {
  const legacyKey = Deno.env.get(legacyName)
  if (legacyKey) return legacyKey

  const keySet = Deno.env.get(keySetName)
  if (!keySet) return undefined

  try {
    return JSON.parse(keySet).default
  } catch {
    return undefined
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid request body' }, 400)
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return jsonResponse({ error: 'Invalid request body' }, 400)
  }

  const { username, email, password } = payload as Record<string, unknown>
  if (
    typeof username !== 'string'
    || !/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)
    || (email !== undefined && typeof email !== 'string')
    || typeof password !== 'string'
    || password.length < 6
  ) {
    return jsonResponse({ error: 'A valid username and password are required' }, 400)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const publishableKey = getKey('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS')
  if (!supabaseUrl || !publishableKey) {
    console.error('Missing Supabase environment variables for signup function')
    return jsonResponse({ error: 'Authentication service is unavailable' }, 500)
  }

  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const normalizedEmail = typeof email === 'string' ? email.trim() : ''

  if (normalizedEmail) {
    const { data, error } = await authClient.auth.signUp({
      email: normalizedEmail,
      password,
      options: { data: { username } },
    })

    if (error) return jsonResponse({ error: error.message }, 400)

    if (data.session) {
      return jsonResponse({
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        },
      })
    }

    return jsonResponse({ emailConfirmationRequired: true })
  }

  const serviceRoleKey = getKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS')
  if (!serviceRoleKey) {
    console.error('Missing Supabase service role key for email-less signup')
    return jsonResponse({ error: 'Authentication service is unavailable' }, 500)
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const authEmail = `${username}@auth.mini-erp.invalid`
  const { data: createdUser, error: createError } = await serviceClient.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
    user_metadata: { username },
  })

  if (createError) {
    if (createError.code === '23505' || createError.message.includes('users_username_key')) {
      return jsonResponse({ error: 'This username is already taken' }, 409)
    }
    console.error('Could not create email-less account:', createError.message)
    return jsonResponse({ error: 'Could not create account' }, 400)
  }

  if (!createdUser.user) {
    console.error('Supabase did not return the created user')
    return jsonResponse({ error: 'Could not create account' }, 500)
  }

  const { data: sessionData, error: signInError } = await authClient.auth.signInWithPassword({
    email: authEmail,
    password,
  })
  if (signInError || !sessionData.session) {
    console.error('Could not sign in after creating email-less account:', signInError?.message)
    return jsonResponse({ error: 'Account created, but could not sign in. Please sign in.' }, 500)
  }

  return jsonResponse({
    session: {
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
    },
  })
})
