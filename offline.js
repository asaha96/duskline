import { createHost } from './sessions.js'

// Local loopback uses the same serialized messages and simulation as the network host.
export function connect() {
  const host = createHost(() => 1000)
  const client = {
    readyState: 1,
    send(data) {
      host.receive(peer, data)
    },
  }
  const peer = {
    readyState: 1,
    bufferedAmount: 0,
    send(data) {
      queueMicrotask(() => client.onmessage({ data }))
    },
  }
  host.connect(peer)
  const id = setInterval(host.tick, 1000 / 60)
  client.close = () => {
    clearInterval(id)
    host.leave(peer)
    client.readyState = 3
  }
  return client
}
