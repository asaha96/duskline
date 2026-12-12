// The WebSocket host and offline edition use the same input, room and tick logic.
import { Game, player, take } from './sim.js'
import { DRAFT_MS } from './public/data.js'
export function createHost(nextCode, clock = () => performance.now()) {
  let rooms = new Map(),
    seq = 0

  const send = (s, data) => {
    if (s.readyState === 1) s.send(JSON.stringify(data))
  }
  const lobby = (r) =>
    r.users.forEach((s) =>
      send(s, {
        t: 'room',
        code: r.code,
        players: r.users.map(({ id, h }) => ({ id, h })),
        lan: s.inviteBase || '',
      }),
    )
  function leave(s) {
    let r = s.room
    if (!r) return
    s.room = null
    r.users = r.users.filter((u) => u !== s)
    if (!r.users.length) rooms.delete(r.code)
    else if (!r.game) lobby(r)
    else r.game.ps = r.game.ps.filter((p) => p.id !== s.id)
  }
  function start(r) {
    r.deadline = 0
    r.game = new Game(r.users.map((s) => player(s.id, s.h)))
    r.users.forEach((u) => send(u, { t: 'begin', solo: r.solo, host: r.users[0].id }))
  }
  function connect(s) {
    s.id = ++seq
    send(s, { t: 'id', id: s.id })
  }
  function receive(s, buf) {
    let msg
    try {
      msg = JSON.parse(buf)
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return
    const { t, h, code } = msg,
      r = s.room
    if (t === 'leave') {
      leave(s)
      return
    }
    if (!r) {
      if (!(Number.isInteger(h) && h >= 0 && h <= 5)) return
      s.h = h
      if (t === 'join') {
        const room = rooms.get(code)
        if (!room || room.game || room.users.length >= 4)
          return send(s, {
            t: 'error',
            msg: !room
              ? 'Room not found on this server.'
              : room.game
                ? 'Run already started.'
                : 'This room is full.',
          })
        s.room = room
        room.users.push(s)
        lobby(room)
      } else if (t === 'host' || t === 'solo') {
        if (rooms.size >= 128) return send(s, { t: 'error', msg: 'Server full. Try again later.' })
        let id = String(nextCode())
        while (rooms.has(id)) id = String(1000 + ((Number(id) - 999) % 9000))
        let room = (s.room = { code: id, users: [s], solo: t === 'solo' })
        rooms.set(id, room)
        if (room.solo) start(room)
        else lobby(room)
      }
      return
    }
    const g = r.game,
      host = s === r.users[0]
    if (t === 'start' && host && (!g || ['lost', 'won'].includes(g.state))) {
      start(r)
      return
    }
    if (!g && t === 'select' && Number.isInteger(h) && h >= 0 && h < 6) {
      s.h = h
      lobby(r)
    }
    if (!g) return
    const p = g.ps.find((p) => p.id === s.id)
    if (t === 'pause' && r.solo && g.state === 'play') r.paused = !!msg.on
    if (t === 'pick' && g.state === 'draft' && clock() < r.deadline && p.choice?.includes(msg.key)) {
      take(p, msg.key)
      p.choice = null
    }
    if (t === 'input' && Number.isFinite(msg.yaw) && Number.isFinite(msg.pitch)) {
      let u = { yaw: msg.yaw % 6.283185307, pitch: Math.max(-1.4, Math.min(1.4, msg.pitch)) }
      for (let k of ['w', 'a', 's', 'd', 'jump', 'fire', 'dash', 'slide', 1, 2, 3]) u[k] = !!msg[k]
      for (let k of [1, 2, 3, 'jump', 'fire', 'dash', 'slide']) if (u[k] && !p.input[k]) p.pending[k] = true
      p.input = u
    }
  }
  let frame = 0
  function tick() {
    frame++
    for (let r of rooms.values()) {
      const g = r.game
      if (!g || r.paused) continue
      if (g.state === 'travel' && clock() >= r.deadline) {
        r.deadline = 0
        g.next()
      }
      if (g.state === 'draft') {
        if (clock() >= r.deadline) {
          for (const p of g.ps)
            if (p.choice) {
              p.autoPick = p.choice[0]
              take(p, p.autoPick)
              p.choice = null
            }
        }
        if (g.ps.every((p) => !p.choice)) {
          r.deadline = 0
          g.next()
        }
      }
      g.step(1 / 60)
      if (['draft', 'travel'].includes(g.state) && !r.deadline) {
        r.deadline = clock() + (g.state === 'travel' ? 2250 : DRAFT_MS)
        for (const p of g.ps) p.autoPick = null
      }
      if (frame % (g.state === 'play' ? 2 : 8)) continue
      let data = JSON.stringify(
        { t: 'state', draftMs: Math.max(0, r.deadline - clock()), ...g.snapshot() },
        (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v),
      )
      for (let s of r.users) if (s.readyState === 1 && s.bufferedAmount < 131072) s.send(data)
    }
  }
  return { connect, receive, leave, tick }
}
