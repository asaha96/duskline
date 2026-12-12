// End-to-end protocol smoke test. Start a local server before running this script.
import WebSocket from 'ws'
import assert from 'node:assert/strict'
const url = 'ws://127.0.0.1:' + (process.env.PORT || 4173)
const cs = []
let code,
  started = false,
  done = false,
  prev = '',
  fifth = false,
  missing = 0
const heroes = [0, 1, 4, 5]
const send = (s, t, data = {}) => s.send(JSON.stringify({ t, ...data }))
function connect(i) {
  const s = new WebSocket(url)
  cs.push(s)
  s.on('message', (raw) => {
    const m = JSON.parse(raw)
    if (m.t === 'id') {
      s.player = m.id
      send(s, i === 0 ? 'host' : 'join', { h: heroes[i] || 0, code })
    }
    if (m.t === 'room' && i === 0) {
      code = m.code
      if (!started && m.players.length === cs.length) connect(cs.length)
    }
    if (m.t === 'error') {
      assert.equal(i, 4)
      assert.match(m.msg, /full/)
      fifth = true
      s.close()
      started = true
      send(cs[0], 'start')
    }
    if (m.t !== 'state' || done) return
    const p = m.ps.find((p) => p.id === s.player)
    assert.equal(p.h, heroes[i])
    assert.equal(m.ps.length, 4)
    if (i === 0 && m.wave + m.state !== prev) {
      prev = m.wave + m.state
      console.log(
        prev,
        m.time,
        'HP',
        m.ps.map((q) => Math.round(q.hp)),
        'damage',
        m.ps.map((q) => Math.round(q.damage)),
      )
    }
    if (m.state === 'travel') return
    if (m.state === 'draft') {
      if (p.choice && m.wave !== s.picked) {
        const key =
          [
            'power',
            'powder',
            'ghost',
            'rush',
            'comet',
            'spring',
            'haste',
            'fang',
            'glass',
            'wire',
            'heart',
            'nova',
          ].find((k) => p.choice.includes(k)) || p.choice[0]
        send(s, 'pick', { key })
        s.picked = m.wave
      }
      return
    }
    if (m.state === 'won' || m.state === 'lost') {
      done = true
      assert.equal(m.state, 'won')
      assert(fifth)
      assert(m.ps.every((q) => q.damage > 0 && Object.values(q.items).reduce((a, b) => a + b, 0) === 8))
      console.log('Four clients won, 8 picks each, fifth player rejected.')
      for (let c of cs) c.close()
      return
    }
    const targets = m.ms.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))
    const target = m.mission.beacons[i % m.mission.beacons.length]
    if (target) {
      const d = Math.hypot(target.x - p.x, target.z - p.z)
      const near = d < (target.tram || target.hold ? 4 : 2.5)
      const aim = near && targets.length ? targets[0] : target
      send(s, 'input', {
        w: !near,
        jump: !target.dive && !near,
        slide: !!target.dive && near,
        fire: true,
        yaw: Math.atan2(aim.x - p.x, p.z - aim.z),
        pitch: near ? Math.atan2(aim.y - p.y - 1.85, Math.hypot(aim.x - p.x, aim.z - p.z)) : -0.06,
      })
      return
    }
    const a = targets.find((m) => m.elite) || targets.find((m) => !(m.shield > 0)) || targets[0]
    if (!a) {
      send(s, 'input', { jump: true, d: true, yaw: m.time, pitch: 0 })
      return
    }
    let dx = a.x - p.x,
      dz = a.z - p.z,
      d = Math.hypot(dx, dz)
    let input = {
      fire: true,
      w: d > 10,
      d: d <= 10,
      jump: true,
      yaw: Math.atan2(dx, -dz) - Math.asin(Math.min(0.97, 0.8 / d)),
      pitch: Math.atan2(a.y - p.y - 1.85, d),
      dash: d < 5 && !p.cd[4],
    }
    for (let k = 1; k <= 3; k++) input[k] = !p.cd[k] && (!p.rope || k !== 2)
    if (p.rope) input[1] = p.buff.swing > 1
    send(s, 'input', input)
  })
}
connect(0)
