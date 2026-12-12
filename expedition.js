import { levels, drops } from './public/campaign.js'
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function begin(g) {
  const [, mode, weather] = levels[g.wave - 1]
  const zombie = g.wave > 1 && g.roll() < 0.02
  g.mission = {
    mode: zombie ? 'zombie' : mode,
    weather,
    zombie,
    water: weather === 'flood' ? 3.65 : 0,
    remaining: mode === 'survive' ? 22 + g.stage * 2 : 0,
    beacons:
      !zombie && mode === 'relay'
        ? [
            [-29, 0],
            [0, -24],
            [29, 0],
          ].map(([x, z], id) => ({ id, x, z, y: g.height({ x, z }) }))
        : [],
    window: 0,
    revived: 0,
  }
  const q = g.mission
  if (q.mode === 'escort') q.beacons = [{ id: 0, x: 4.6, y: 0, z: 9, tram: true, progress: 0 }]
  if (q.mode === 'capture')
    q.beacons = [-1, 1].map((s, id) => ({ id, x: 24 * s, y: 0, z: 0, hold: true, progress: 0 }))
  if (q.mode === 'salvage') q.beacons = [{ id: 0, x: 0, y: 0, z: -16, dive: true }]
  g.graves = []
  g.drops = []
  g.hazardAt = 3.2
}
export function defeat(g, m) {
  const q = g.mission
  if (q.zombie) {
    if (!g.graves.length) q.window = 90
    g.graves.push({ type: m.type, x: m.x, z: m.z })
  }
  if (m.type !== 'boss' && g.drops.length < 12 && (m.elite || g.roll() < 0.13)) {
    const k = g.roll(),
      kind = k < 0.68 ? 'heal' : k < 0.84 ? 'fury' : 'focus'
    g.drops.push({ id: ++g.uid, kind, x: m.x, z: m.z, y: g.height(m) + 0.86, ttl: 15 })
  }
}
export function updateField(g, dt) {
  const q = g.mission,
    live = g.ps.filter((p) => p.hp > 0)
  if (q.mode === 'survive') q.remaining = Math.max(0, q.remaining - dt)
  if (q.weather === 'flood') {
    const surge = g.ms.find((m) => m.type === 'boss')?.phase || 0
    q.water = 3.65 + 0.7 * Math.sin(g.elapsed * 0.47) + surge * 0.42
    for (const p of live) {
      p.submerged = p.y + 1.58 < q.water
      if (!p.submerged) {
        p.depthTime = 0
        p.drownTick = 0
        continue
      }
      p.depthTime += dt
      p.drownTick += dt
      if (p.drownTick >= 0.25) {
        p.drownTick -= 0.25
        const n = Math.min(p.hp, 2 + Math.min(3, p.depthTime * 0.6))
        p.hp -= n
        p.taken += n
        if (!p.hp) p.rope = null
        g.event('drown', p, 0x58dbff, 1, null, n, p.id)
      }
    }
  }
  if ((q.weather === 'acid' || q.weather === 'storm') && g.elapsed > g.hazardAt) {
    const acid = q.weather === 'acid'
    g.hazardAt = g.elapsed + (acid ? 3.8 : 3.1)
    for (const p of live) {
      const center = { x: p.x + 0.22 * p.vx, z: p.z + 0.22 * p.vz }
      center.y = g.height(center)
      g.strike(center, acid ? 5.4 : 3.8, acid ? 1.28 : 0.98, acid ? 11 : 19, acid ? 'acid' : 'storm')
    }
  }
  q.beacons = q.beacons.filter((node) => {
    if (node.tram || node.hold) {
      node.moving = live.some((p) => p.hp > 0 && distance(p, node) < (node.tram ? 8 : 6))
      if (node.moving) node.progress = Math.min(1, node.progress + dt / (node.tram ? 14 : 4))
      if (node.tram) node.z = 9 - 50 * node.progress
      if (node.progress < 1) return true
    } else if (
      !live.some((p) => p.hp > 0 && distance(p, node) < 4 && (!node.dive || (p.submerged && p.y < 0.95)))
    )
      return true
    if (node.seal) g.event('unlock', node, 0xfaef79, 5)
    g.event('ring', node, 0xffda78, 8)
    return false
  })
  const boss = g.ms.find((m) => m.shield > 0)
  if (boss && !q.beacons.length) {
    boss.shield = 0
    boss.cd = 1.1
    g.event('break', boss, 0xffd689, 12)
  }
  g.drops = g.drops.filter((d) => {
    if ((d.ttl -= dt) <= 0) return false
    const owner = live.find(
      (p) => distance(p, d) < 3.25 && Math.abs(p.y + 1 - d.y) < 4 && (d.kind !== 'heal' || p.hp < p.max),
    )
    if (!owner) return true
    if (d.kind === 'heal') g.heal(owner, owner.max * 0.32)
    else owner.buff[d.kind] = 5
    g.event(d.kind, d, drops[d.kind][1], 1, null, 0, owner.id)
    return false
  })
  if (q.zombie && g.graves.length && (q.window -= dt) <= 0 && (g.ms.length || g.left)) {
    for (const corpse of g.graves)
      if (g.roll() < 0.5) {
        g.spawn(corpse.type, corpse.x, corpse.z)
        q.revived++
      }
    g.graves = []
    q.window = 0
  }
}
export function complete(g) {
  switch (g.mission.mode) {
    case 'salvage':
    case 'capture':
    case 'escort':
    case 'relay':
      return !g.mission.beacons.length
    case 'hunt':
      return !g.ms.some((m) => m.elite)
    case 'survive':
      return g.mission.remaining <= 0
    default:
      return g.left <= 0 && !g.ms.length
  }
}
