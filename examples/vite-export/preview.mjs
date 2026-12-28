import { existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { GET, POST } from '../report+api.mjs'

const host = '127.0.0.1'
const port = 4173
const origin = `http://${host}:${port}`
const attempt = 'first-export/november-attempt'
const database = 'first-export/first-export.sqlite'

if (process.cwd() !== resolve(import.meta.dirname, '..') ||
    process.env.NODE_ENV !== 'development' || process.env.LOCAL_EXPORT !== '1' ||
    !existsSync('first-export/worker.mjs') || !existsSync('web/dist/index.html')) {
  throw Error('Start the local preview from the original folder after building the app.')
}

async function november(req, res, next) {
  if (req.headers.host !== `${host}:${port}`) return res.writeHead(403).end()
  if (req.url !== '/api/november') return next()
  res.setHeader('Cache-Control', 'no-store')
  const save = req.method === 'POST'
  if (!save && req.method !== 'GET') return res.writeHead(405, { Allow: 'GET, POST' }).end()
  if (save && (req.headers.origin !== origin || req.headers['x-save-export'] !== 'november')) {
    return res.writeHead(403).end()
  }

  try {
    if (save) {
      if (existsSync(database)) return res.writeHead(409).end()
      // Reserve one attempt before calling the route, even if the process stops.
      writeFileSync(attempt, 'november 2026-11\n', { flag: 'wx', mode: 0o600 })
    } else if (existsSync(attempt) && !existsSync(database)) {
      return res.writeHead(503).end()
    }
    const request = new Request(origin + req.url, { method: req.method, headers: req.headers })
    const response = await (save ? POST : GET)(request)
    const body = await response.text()
    res.writeHead(response.status, { 'Content-Type': 'application/json' }).end(body)
  } catch {
    res.writeHead(503).end()
  }
}

const server = await preview({
  root: import.meta.dirname, configFile: false, envDir: false, appType: 'mpa',
  preview: { host, port, strictPort: true, cors: false },
  plugins: [{
    name: 'local-november',
    configurePreviewServer({ middlewares }) { middlewares.use(november) },
  }],
})
server.printUrls()
