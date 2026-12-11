import { asset } from './files.js'
import http from 'node:http'
import { networkInterfaces } from 'node:os'
import { createHost } from './sessions.js'
import { WebSocketServer } from 'ws'
import { randomInt } from 'node:crypto'

const port = Number(process.env.PORT || 4173)
const lan = Object.values(networkInterfaces())
  .flat()
  .find((a) => a.family === 'IPv4' && !a.internal)?.address
const types = {
  svg: 'image/svg+xml',
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  png: 'image/png',
}
const server = http.createServer(async (req, res) => {
  let path = req.url.split('?')[0]
  if (path === '/healthz') return res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok')
  if (path === '/') path = '/index.html'
  const ext = path.split('.').pop()
  if (!/^\/[a-z0-9/_.-]+$/i.test(path) || path.includes('..') || !Object.hasOwn(types, ext)) {
    res.writeHead(404).end()
    return
  }
  try {
    const file = await asset(path)
    res
      .writeHead(200, {
        'Content-Type': types[ext],
        'Cache-Control': ext === 'png' ? 'public, max-age=3600' : 'no-cache',
      })
      .end(file)
  } catch {
    res.writeHead(404).end()
  }
})

const host = createHost(() => randomInt(1000, 10000))
const wss = new WebSocketServer({ server, maxPayload: 2048 })
const inviteBase = process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL).origin : ''
wss.on('connection', (socket, req) => {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || '')
  socket.inviteBase =
    inviteBase || (local && lan && !process.env.CONTAINER ? 'http://' + lan + ':' + port : '')
  socket.alive = true
  socket.on('pong', () => {
    socket.alive = true
  })
  socket.on('close', () => host.leave(socket))
  socket.on('error', () => host.leave(socket))
  socket.on('message', (data) => host.receive(socket, data))
  host.connect(socket)
})
// A dead connection must not block its squad at the next reward screen.
setInterval(() => {
  for (const socket of wss.clients) {
    if (!socket.alive) {
      socket.terminate()
      continue
    }
    socket.alive = false
    socket.ping()
  }
}, 30000).unref()
setInterval(host.tick, 1000 / 60)
server.listen(port, '0.0.0.0', () => {
  console.log('Duskline • http://localhost:' + port)
  if (inviteBase) console.log('Invite base • ' + inviteBase)
  else if (lan && !process.env.CONTAINER) console.log('LAN • http://' + lan + ':' + port)
})
