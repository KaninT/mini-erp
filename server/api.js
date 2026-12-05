import { createClient } from '@supabase/supabase-js'
import {
  createSessionToken,
  getSessionExpiry,
  hashPassword,
  hashSessionToken,
  verifyPassword,
  DUMMY_PASSWORD_HASH,
} from './auth.js'

const MAX_BODY_BYTES = 1024 * 1024
const USER_SELECT = 'id, username, email, display_name'
let databaseClient

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function getServiceKey() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return process.env.SUPABASE_SERVICE_ROLE_KEY
  if (process.env.SUPABASE_SECRET_KEY) return process.env.SUPABASE_SECRET_KEY
  if (process.env.SUPABASE_SECRET_KEYS) {
    const keySet = JSON.parse(process.env.SUPABASE_SECRET_KEYS)
    if (typeof keySet.default === 'string') return keySet.default
  }
  return null
}

function getDatabaseClient() {
  if (databaseClient) return databaseClient
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = getServiceKey()
  if (!supabaseUrl || !serviceKey) {
    throw new Error('Set SUPABASE_URL and a server-only service key')
  }
  databaseClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  })
  return databaseClient
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  })
  response.end(JSON.stringify(body))
}

async function readJson(request) {
  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > MAX_BODY_BYTES) {
      request.resume()
      throw new HttpError(413, 'Request body is too large')
    }
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Invalid request body')
  }
}

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validSignup(payload) {
  return typeof payload.username === 'string'
    && /^[a-z0-9][a-z0-9_.-]{2,31}$/.test(payload.username.trim().toLowerCase())
    && (payload.email === undefined || typeof payload.email === 'string')
    && (typeof payload.email !== 'string' || payload.email.trim().length <= 254)
    && (typeof payload.email !== 'string'
      || !payload.email.trim()
      || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email.trim()))
    && typeof payload.password === 'string'
    && payload.password.length >= 6
    && payload.password.length <= 256
}

function isValidProduct(product) {
  return isObject(product)
    && typeof product.code === 'string'
    && product.code.trim().length > 0
    && typeof product.name === 'string'
    && product.name.trim().length > 0
    && typeof product.price === 'number'
    && Number.isFinite(product.price)
    && product.price >= 0
    && typeof product.stock === 'number'
    && Number.isInteger(product.stock)
    && product.stock >= 0
}

function isValidLegacyData(data) {
  return Array.isArray(data.products)
    && data.products.every((product) =>
      isObject(product)
      && typeof product.id === 'string'
      && typeof product.name === 'string'
      && typeof product.price === 'number'
      && Number.isFinite(product.price)
      && product.price >= 0
      && Number.isInteger(product.stock)
      && product.stock >= 0
    )
    && Array.isArray(data.sales)
    && data.sales.every((sale) =>
      isObject(sale)
      && typeof sale.id === 'string'
      && typeof sale.createdAt === 'string'
      && Number.isFinite(Date.parse(sale.createdAt))
      && typeof sale.total === 'number'
      && Number.isFinite(sale.total)
      && sale.total >= 0
      && Array.isArray(sale.items)
      && sale.items.length > 0
      && sale.items.every((item) =>
        isObject(item)
        && typeof item.productId === 'string'
        && typeof item.name === 'string'
        && typeof item.price === 'number'
        && Number.isFinite(item.price)
        && item.price >= 0
        && Number.isInteger(item.quantity)
        && item.quantity > 0
      )
    )
}

async function createAppSession(client, user) {
  const token = createSessionToken()
  const { error } = await client.from('app_sessions').insert({
    token_hash: hashSessionToken(token),
    user_id: user.id,
    expires_at: getSessionExpiry(),
  })
  if (error) throw error
  return { token, user }
}

async function authenticate(request, client) {
  const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
  if (!token) return null

  const tokenHash = hashSessionToken(token)
  const { data: session, error: sessionError } = await client
    .from('app_sessions')
    .select('user_id, expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle()
  if (sessionError) throw sessionError
  if (!session) return null

  if (Date.parse(session.expires_at) <= Date.now()) {
    const { error } = await client.from('app_sessions').delete().eq('token_hash', tokenHash)
    if (error) throw error
    return null
  }

  const { data: user, error: userError } = await client
    .from('app_users')
    .select(USER_SELECT)
    .eq('id', session.user_id)
    .maybeSingle()
  if (userError) throw userError
  if (!user) return null
  return { tokenHash, user }
}

function respondDatabaseError(response, message, error) {
  console.error(message, error.message)
  if (error.code === '23505') {
    sendJson(response, 409, { error: 'A record with these details already exists' })
    return
  }
  if (['23502', '23514', '22P02', 'P0001'].includes(error.code)) {
    sendJson(response, 400, { error: error.message })
    return
  }
  sendJson(response, 500, { error: 'Database request failed' })
}

async function handleLogin(response, payload) {
  if (!isObject(payload)
    || typeof payload.identifier !== 'string'
    || !payload.identifier.trim()
    || typeof payload.password !== 'string'
    || payload.password.length < 6
    || payload.password.length > 256) {
    sendJson(response, 400, { error: 'Username/email and password are required' })
    return
  }

  let client
  try {
    client = getDatabaseClient()
  } catch (error) {
    console.error('Could not configure login database access:', error.message)
    sendJson(response, 503, { error: 'Login service is not configured' })
    return
  }

  const identifier = payload.identifier.trim().toLowerCase()
  const { data: user, error } = await client
    .from('app_users')
    .select(`${USER_SELECT}, password_hash`)
    .eq(identifier.includes('@') ? 'email' : 'username', identifier)
    .maybeSingle()
  if (error) {
    respondDatabaseError(response, 'Could not query app_users for login:', error)
    return
  }

  const passwordMatches = await verifyPassword(
    payload.password,
    user?.password_hash ?? DUMMY_PASSWORD_HASH,
  )
  if (!user || !passwordMatches) {
    sendJson(response, 401, { error: 'Invalid username/email or password' })
    return
  }

  try {
    const session = await createAppSession(client, {
      id: user.id,
      username: user.username,
      email: user.email,
      display_name: user.display_name,
    })
    sendJson(response, 200, { session })
  } catch (error) {
    respondDatabaseError(response, 'Could not create app session:', error)
  }
}

async function handleSignup(response, payload) {
  if (!isObject(payload) || !validSignup(payload)) {
    sendJson(response, 400, { error: 'A valid username, email, and password are required' })
    return
  }

  let client
  try {
    client = getDatabaseClient()
  } catch (error) {
    console.error('Could not configure signup database access:', error.message)
    sendJson(response, 503, { error: 'Signup service is not configured' })
    return
  }

  const username = payload.username.trim().toLowerCase()
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() || null : null
  let passwordHash
  try {
    passwordHash = await hashPassword(payload.password)
  } catch (error) {
    console.error('Could not hash signup password:', error.message)
    sendJson(response, 500, { error: 'Could not create account' })
    return
  }

  const { data: user, error } = await client
    .from('app_users')
    .insert({
      username,
      email,
      password_hash: passwordHash,
      display_name: username,
    })
    .select(USER_SELECT)
    .single()
  if (error) {
    if (error.code === '23505') {
      sendJson(response, 409, { error: 'This username or email is already in use' })
      return
    }
    respondDatabaseError(response, 'Could not create app user:', error)
    return
  }

  try {
    const session = await createAppSession(client, user)
    sendJson(response, 201, { session })
  } catch (sessionError) {
    console.error('Account created but session creation failed:', sessionError.message)
    sendJson(response, 500, { error: 'Account created, but could not start a session. Please log in.' })
  }
}

async function handleStore(response, request, payload) {
  if (!isObject(payload) || typeof payload.action !== 'string') {
    sendJson(response, 400, { error: 'Action is required' })
    return
  }

  let client
  try {
    client = getDatabaseClient()
  } catch (error) {
    console.error('Could not configure store database access:', error.message)
    sendJson(response, 503, { error: 'Store service is not configured' })
    return
  }

  let auth
  try {
    auth = await authenticate(request, client)
  } catch (error) {
    respondDatabaseError(response, 'Could not validate app session:', error)
    return
  }
  if (!auth) {
    sendJson(response, 401, { error: 'Your session has expired. Please log in again.' })
    return
  }

  const userId = auth.user.id
  if (payload.action === 'session') {
    sendJson(response, 200, { user: auth.user })
    return
  }

  if (payload.action === 'logout') {
    const { error } = await client.from('app_sessions').delete().eq('token_hash', auth.tokenHash)
    if (error) respondDatabaseError(response, 'Could not revoke app session:', error)
    else sendJson(response, 200, { success: true })
    return
  }

  if (payload.action === 'update_profile') {
    const displayName = typeof payload.display_name === 'string' ? payload.display_name.trim() : ''
    if (!displayName || displayName.length > 80) {
      sendJson(response, 400, { error: 'Display name must contain 1 to 80 characters' })
      return
    }
    const { data, error } = await client
      .from('app_users')
      .update({ display_name: displayName })
      .eq('id', userId)
      .select(USER_SELECT)
      .single()
    if (error) respondDatabaseError(response, 'Could not update app user:', error)
    else sendJson(response, 200, { user: data })
    return
  }

  if (payload.action === 'load') {
    try {
      let productsResult = await client
        .from('products')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
      let salesResult = await client
        .from('sales')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (productsResult.error) throw productsResult.error
      if (salesResult.error) throw salesResult.error

      let legacyData = null
      if (!productsResult.data.length && !salesResult.data.length) {
        if (typeof payload.legacy_data === 'string' && payload.legacy_data) {
          try {
            legacyData = JSON.parse(payload.legacy_data)
          } catch {
            sendJson(response, 400, { error: 'Legacy store data is not valid JSON' })
            return
          }
          if (!isObject(legacyData) || !isValidLegacyData(legacyData)) {
            sendJson(response, 400, { error: 'Legacy store data has an invalid format' })
            return
          }
        }

        const { error } = await client.rpc('initialize_store', {
          p_user_id: userId,
          p_products: legacyData?.products ?? [],
          p_sales: legacyData?.sales ?? [],
        })
        if (error) throw error

        productsResult = await client
          .from('products')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: true })
        salesResult = await client
          .from('sales')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
        if (productsResult.error) throw productsResult.error
        if (salesResult.error) throw salesResult.error
      }

      sendJson(response, 200, {
        products: productsResult.data,
        sales: salesResult.data,
        legacy_imported: Boolean(legacyData),
      })
    } catch (error) {
      respondDatabaseError(response, 'Could not load store data:', error)
    }
    return
  }

  if (payload.action === 'insert_product' || payload.action === 'update_product') {
    if (!isValidProduct(payload.product)) {
      sendJson(response, 400, { error: 'Invalid product details' })
      return
    }
    const values = {
      code: payload.product.code.trim(),
      name: payload.product.name.trim(),
      price: payload.product.price,
      stock: payload.product.stock,
    }
    if (payload.action === 'insert_product') {
      const { data, error } = await client
        .from('products')
        .insert({ ...values, user_id: userId })
        .select('*')
        .single()
      if (error) respondDatabaseError(response, 'Could not insert product:', error)
      else sendJson(response, 201, { product: data })
      return
    }

    if (typeof payload.product_id !== 'string') {
      sendJson(response, 400, { error: 'Product id is required' })
      return
    }
    const { data, error } = await client
      .from('products')
      .update(values)
      .eq('id', payload.product_id)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle()
    if (error) respondDatabaseError(response, 'Could not update product:', error)
    else if (!data) sendJson(response, 404, { error: 'Product not found' })
    else sendJson(response, 200, { product: data })
    return
  }

  if (payload.action === 'delete_product') {
    if (typeof payload.product_id !== 'string') {
      sendJson(response, 400, { error: 'Product id is required' })
      return
    }
    const { data, error } = await client
      .from('products')
      .delete()
      .eq('id', payload.product_id)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle()
    if (error) respondDatabaseError(response, 'Could not delete product:', error)
    else if (!data) sendJson(response, 404, { error: 'Product not found' })
    else sendJson(response, 200, data)
    return
  }

  if (payload.action === 'create_sale') {
    if (!Array.isArray(payload.items) || typeof payload.receipt_number !== 'string') {
      sendJson(response, 400, { error: 'Invalid sale details' })
      return
    }
    const { data, error } = await client.rpc('create_sale', {
      p_user_id: userId,
      p_items: payload.items,
      p_receipt_number: payload.receipt_number,
    })
    if (error) respondDatabaseError(response, 'Could not create sale:', error)
    else sendJson(response, 201, { sale: data })
    return
  }

  sendJson(response, 400, { error: 'Unknown action' })
}

function setCorsHeaders(request, response) {
  const origin = request.headers.origin
  if (!origin) return true

  const allowedOrigins = new Set([process.env.APP_ORIGIN].filter(Boolean))
  if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:5173')
    allowedOrigins.add('http://127.0.0.1:5173')
  }
  let parsedOrigin
  try {
    parsedOrigin = new URL(origin)
  } catch {
    return false
  }
  const sameHost = parsedOrigin.host === request.headers.host
  if (!sameHost && !allowedOrigins.has(origin)) return false

  response.setHeader('Access-Control-Allow-Origin', origin)
  response.setHeader('Vary', 'Origin')
  return true
}

export async function handleApiRequest(request, response) {
  if (!setCorsHeaders(request, response)) {
    sendJson(response, 403, { error: 'Origin is not allowed' })
    return
  }
  response.setHeader('Cache-Control', 'no-store')

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Headers': 'authorization, content-type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    })
    response.end()
    return
  }

  const pathname = new URL(request.url, 'http://localhost').pathname
  if (pathname === '/api/health' && request.method === 'GET') {
    sendJson(response, 200, { status: 'ok' })
    return
  }

  const endpoint = {
    '/api/login': handleLogin,
    '/api/signup': handleSignup,
  }[pathname]
  if (endpoint) {
    if (request.method !== 'POST') {
      sendJson(response, 405, { error: 'Method not allowed' })
      return
    }
    try {
      const payload = await readJson(request)
      await endpoint(response, payload)
    } catch (error) {
      if (error instanceof HttpError) sendJson(response, error.status, { error: error.message })
      else {
        console.error('API request failed:', error)
        sendJson(response, 500, { error: 'Internal server error' })
      }
    }
    return
  }

  if (pathname === '/api/store') {
    if (request.method !== 'POST') {
      sendJson(response, 405, { error: 'Method not allowed' })
      return
    }
    try {
      const payload = await readJson(request)
      await handleStore(response, request, payload)
    } catch (error) {
      if (error instanceof HttpError) sendJson(response, error.status, { error: error.message })
      else {
        console.error('Store API request failed:', error)
        sendJson(response, 500, { error: 'Internal server error' })
      }
    }
    return
  }

  sendJson(response, 404, { error: 'API route not found' })
}
