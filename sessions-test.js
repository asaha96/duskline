import assert from 'node:assert/strict'
import { createHost } from './sessions.js'

const server = createHost(() => 1000)
function attach() {
  const events = []
  const client = {
    readyState: 1,
    bufferedAmount: 0,
    send(data) {
      events.push(JSON.parse(data))
    },
  }
  server.connect(client)
  return {
    client,
    events,
    send(t, msg = {}) {
      server.receive(client, JSON.stringify({ t, h: 0, ...msg }))
    },
  }
}
const owner = attach(),
  other = attach(),
  guest = attach()
owner.send('host')
other.send('host')
const code = owner.events.at(-1).code
assert.notEqual(code, other.events.at(-1).code)
guest.send('join', { code })
assert.equal(owner.events.at(-1).players.length, 2)
guest.send('select', { h: 3 })
guest.send('select', { h: 8 })
assert.equal(owner.events.at(-1).players[1].h, 3)
guest.send('start')
assert.equal(guest.events.at(-1).t, 'room')
server.leave(owner.client)
guest.send('start')
assert.equal(guest.events.at(-1).t, 'begin')
for (let i = 0; i < 2; i++) server.tick()
assert.equal(guest.events.at(-1).ps.length, 1)
assert.equal(other.events.at(-1).t, 'room')
other.send('leave')
other.send('solo')
other.send('pause', { on: true })
for (let i = 0; i < 10; i++) server.tick()
assert.equal(other.events.at(-1).t, 'begin')
other.send('pause', { on: false })
for (let i = 0; i < 2; i++) server.tick()
assert.equal(other.events.at(-1).state, 'play')
console.log('PASS · room isolation, host migration, solo pause and resume')

// An early choice is final. An idle teammate gets precisely one upgrade on expiry.
{
  let now = 10
  const host = createHost(
    () => 1234,
    () => now,
  )
  const clients = [0, 1].map(() => ({
    readyState: 1,
    bufferedAmount: 0,
    send(data) {
      this.last = JSON.parse(data)
    },
  }))
  const [a, b] = clients
  clients.forEach((c) => host.connect(c))
  const act = (c, t, fields = {}) => host.receive(c, JSON.stringify({ t, h: 0, ...fields }))
  act(a, 'host')
  act(b, 'join', { code: '1234' })
  act(a, 'start')
  const g = a.room.game
  function clear() {
    g.left = 0
    g.mission.remaining = 0
    g.mission.beacons = []
    g.ms = []
    for (let j = 0; j < 8; j++) host.tick()
  }
  clear()
  assert.equal(a.last.draftMs, 5000)
  const [p, q] = g.ps,
    manual = p.choice[2],
    auto = q.choice[0]
  act(a, 'pick', { key: manual })
  now += 4999
  host.tick()
  assert.equal(g.state, 'draft')
  assert.equal(p.items[manual], 1)
  now++
  act(b, 'pick', { key: q.choice[1] })
  host.tick()
  assert.equal(g.wave, 2)
  assert.deepEqual(q.items, { [auto]: 1 })
  assert.equal(q.autoPick, auto)
  assert.deepEqual(p.items, { [manual]: 1 })
  clear()
  assert.equal(g.state, 'travel')
  assert.equal(a.last.draftMs, 2250)
  now += 2250
  host.tick()
  assert.equal(g.wave, 3)
  clear()
  now += 2250
  host.tick()
  assert.equal(g.wave, 4)
  clear()
  act(a, 'pick', { key: p.choice[0] })
  act(b, 'pick', { key: q.choice[1] })
  host.tick()
  assert.equal(g.wave, 5)
  assert.equal(q.autoPick, null)
  act(b, 'leave')
  clear()
  now += 5000
  host.tick()
  assert.equal(g.wave, 6)
  assert.equal(
    Object.values(p.items).reduce((a, b) => a + b),
    2,
  )
  console.log('PASS · five-second deadline, early picks, late picks, disconnects and next-wave reset')
}
import { LocalMotion, Track, Playback } from './public/motion.js'
{
  const track = new Track(),
    clock = new Playback()
  const at = (x, yaw) => ({ x, y: 1, z: 0, vx: 9, vy: 0, vz: 0, yaw })
  track.push(0, at(0, 3.13))
  track.push(1 / 30, at(0.3, -3.13))
  assert(Math.abs(track.sample(1 / 60).x - 0.15) < 0.001)
  assert(Math.abs(track.sample(1 / 60).yaw - Math.PI) < 0.01)
  track.push(2 / 30, at(13, 0))
  assert.equal(track.sample(0.05).x, 0.3)
  assert.equal(track.sample(0.07).x, 13)
  clock.sync(1)
  let before = clock.t
  for (let i = 0; i < 60; i++) {
    if (i % 4 === 0) clock.sync(1 + i / 60)
    const time = clock.advance(1 / 60)
    assert(time >= before && time <= clock.latest)
    before = time
  }
  console.log('PASS · teammate interpolation, yaw wrap, blink and packet gaps')
}

{
  for (const hz of [30, 60, 120]) {
    const m = new LocalMotion(),
      p = { x: 0, y: 0, z: 0 }
    for (let j = 0; j < hz; j++) {
      const t = j / hz
      if (j % (hz / 30) === 0) m.push(t, { x: 9 * t, y: 0, z: -3 * t, vx: 9, vy: 0, vz: -3 })
      m.advance(p, 1 / hz)
      assert(Math.abs(p.x - (9 * (j + 1)) / hz) < 1e-5)
    }
    for (let j = 0; j < 20; j++) m.advance(p, 1 / hz)
    assert(p.x <= 9.46, 'prediction must stop when packets stop')
    m.push(2, { x: 9, y: 0, z: -3, vx: 0, vy: -18, vz: 0, ground: true })
    for (let j = 0; j < hz; j++) m.advance(p, 1 / hz)
    assert(Math.abs(p.y) < 1e-5 && Math.abs(p.x - 9) < 1e-5)
  }
  console.log('PASS · local motion at 30, 60 and 120 Hz, ground contact and packet stalls')
}
