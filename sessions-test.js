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
