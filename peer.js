import { Peer } from 'peerjs'
import { createHost } from './sessions.js'

const prefix = 'duskline-v5-'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const generate = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => alphabet[n & 31]).join('')
const unavailable =
  'Could not reach that room. Check the link and make sure the creator still has the lobby open.'

// The owner runs the same authoritative simulation as the Node edition.
// Only the owner connects to all guests. Guest data is always interpreted as input.
export function squad(join, h) {
  const code = join || generate()
  let running = true,
    interval,
    retry,
    guest,
    established = false
  const peer = new Peer(join ? undefined : prefix + code, { secure: true, debug: 0 })
  const timeout = setTimeout(
    () => fail('Connection timed out. A firewall or network may be blocking WebRTC.'),
    20000,
  )
  const onExit = () => socket.close()
  window.addEventListener('pagehide', onExit)
  const socket = {
    readyState: 0,
    close() {
      if (!running) return
      running = false
      window.removeEventListener('pagehide', onExit)
      socket.readyState = 3
      clearInterval(interval)
      clearTimeout(retry)
      clearTimeout(timeout)
      peer.destroy()
    },
    send(data) {
      if (join) {
        if (guest.open) guest.send(data)
      } else server.receive(owner, data)
    },
  }
  function fail(reason) {
    if (!running) return
    socket.close()
    socket.onclose?.(reason)
  }
  function deliver(data) {
    queueMicrotask(() => {
      if (!running) return
      if (typeof data !== 'string' || data.length > 256000) return fail('Invalid room message.')
      try {
        // Never interpolate untrusted markup into the game's HUD.
        const m = JSON.parse(data, (key, value) => {
          if (/[<>"'&]/.test(key) || (typeof value === 'string' && /[<>"'&]/.test(value))) throw Error()
          return value
        })
        if (m.t === 'room') {
          if (m.code !== code || !m.players.some((p) => p.id === socket.id)) throw Error()
          m.lan = ''
          clearTimeout(timeout)
          established = true
        }
        if (m.t === 'error') return fail(m.msg)
        if (m.t === 'id') socket.id = m.id
        socket.onmessage({ data, parsed: m })
      } catch (e) {
        console.error(e)
        fail('The lobby sent an incompatible game update.')
      }
    })
  }
  const server = join ? null : createHost(() => code)
  const owner = { readyState: 1, bufferedAmount: 0, send: deliver }
  peer.on('open', () => {
    if (established || !running || guest) return
    if (join) {
      guest = peer.connect(prefix + code, { serialization: 'raw', reliable: true })
      guest.on('data', deliver)
      guest.on('open', () => {
        if (!running) return
        socket.readyState = 1
        socket.send(JSON.stringify({ t: 'join', code, h }))
      })
      guest.on('close', () => fail('The room closed or the creator disconnected.'))
      guest.on('error', () => fail(unavailable))
    } else {
      socket.readyState = 1
      server.connect(owner)
      server.receive(owner, JSON.stringify({ t: 'host', h }))
      let last = performance.now()
      interval = setInterval(() => {
        const now = performance.now()
        last = Math.max(last, now - 100)
        while (now - last >= 1000 / 60) {
          last += 1000 / 60
          server.tick()
        }
      }, 8)
    }
  })
  peer.on('connection', (channel) => {
    if (join || !running || channel.serialization !== 'raw') return channel.close()
    const remote = {
      get readyState() {
        return channel.open ? 1 : 3
      },
      get bufferedAmount() {
        return channel.dataChannel?.bufferedAmount || 0
      },
      send(data) {
        channel.send(data)
      },
    }
    const timer = setTimeout(() => {
      if (!remote.room) channel.close()
    }, 15000)
    const leave = () => {
      clearTimeout(timer)
      server.leave(remote)
    }
    channel.on('open', () => server.connect(remote))
    channel.on('close', leave)
    channel.on('error', leave)
    let budget = 240,
      since = performance.now()
    channel.on('data', (data) => {
      if (performance.now() - since > 1000) {
        budget = 240
        since = performance.now()
      }
      if (typeof data !== 'string' || data.length > 2048 || --budget < 0) return channel.close()
      let msg
      try {
        msg = JSON.parse(data)
      } catch {
        return
      }
      if (!remote.id || !['join', 'select', 'leave', 'input', 'pick'].includes(msg?.t)) return
      server.receive(remote, data)
    })
  })
  peer.on('disconnected', () => {
    if (running && !join)
      retry = setTimeout(() => {
        if (running && peer.disconnected) peer.reconnect()
      }, 2500)
  })
  peer.on('error', (e) => {
    if (
      established &&
      ['peer-unavailable', 'network', 'webrtc', 'socket-error', 'socket-closed'].includes(e.type)
    )
      return
    fail(
      e.type === 'peer-unavailable'
        ? unavailable
        : 'Online connection failed. Try again or start a solo run.',
    )
  })
  return socket
}
