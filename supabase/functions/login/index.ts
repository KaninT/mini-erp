import { createClient } from 'npm:@supabase/supabase-js@2.78.0'
import { getUsernameFromIdentifier } from './identifier.js'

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

  const { identifier, password } = payload as Record<string, unknown>
  if (
    typeof identifier !== 'string'
    || !identifier.trim()
    || typeof password !== 'string'
    || password.length < 6
  ) {
    return jsonResponse({ error: 'Username/email and password are required' }, 400)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const publishableKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
    console.error('Missing Supabase environment variables for login function')
    return jsonResponse({ error: 'Authentication service is unavailable' }, 500)
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  let email = identifier.trim()
  const username = getUsernameFromIdentifier(email)
  if (username !== null) {
    const { data: profile, error: profileError } = await serviceClient
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle()

    if (profileError) {
      console.error('Could not look up login username:', profileError.message)
      return jsonResponse({ error: 'Authentication service is unavailable' }, 500)
    }
    if (!profile) {
      return jsonResponse({ error: 'Invalid username/email or password' }, 401)
    }

    const { data: userData, error: userError } = await serviceClient.auth.admin
      .getUserById(profile.id)
    if (userError) {
      console.error('Could not retrieve login account:', userError.message)
      return jsonResponse({ error: 'Authentication service is unavailable' }, 500)
    }
    if (!userData.user?.email) {
      return jsonResponse({ error: 'Invalid username/email or password' }, 401)
    }
    email = userData.user.email
  }

  const { data, error } = await authClient.auth.signInWithPassword({ email, password })
  if (error || !data.session) {
    return jsonResponse({ error: 'Invalid username/email or password' }, 401)
  }

  return jsonResponse({
    session: {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    },
  })
})
