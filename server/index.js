import { createServer } from 'node:http'
import { access, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleApiRequest } from './api.js'
import { loadServerEnv } from './env.js'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDirectory = path.join(projectRoot, 'dist')
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}

await loadServerEnv()

async function serveFrontend(request, response) {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  } catch {
    response.writeHead(400).end('Invalid URL')
    return
  }

  const filePath = path.resolve(distDirectory, `.${pathname}`)
  if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${path.sep}`)) {
    response.writeHead(403).end('Forbidden')
    return
  }

  let target = filePath
  try {
    await access(target)
  } catch {
    target = path.join(distDirectory, 'index.html')
  }

  try {
    const content = await readFile(target)
    response.writeHead(200, {
      'Cache-Control': target.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      'Content-Type': contentTypes[path.extname(target)] || 'application/octet-stream',
    })
    response.end(request.method === 'HEAD' ? undefined : content)
  } catch {
    response.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Frontend build is missing. Run npm run build first.')
  }
}

export async function handleAppRequest(request, response) {
  if (new URL(request.url, 'http://localhost').pathname.startsWith('/api/')) {
    await handleApiRequest(request, response)
    return
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405).end('Method not allowed')
    return
  }
  await serveFrontend(request, response)
}

export function createAppServer() {
  return createServer((request, response) => {
    handleAppRequest(request, response).catch((error) => {
      console.error('Request failed:', error)
      if (!response.headersSent) {
        response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      }
      response.end('Internal server error')
    })
  })
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3001)
  createAppServer().listen(port, '0.0.0.0', () => {
    console.log(`Mini ERP server listening on port ${port}`)
  })
}
