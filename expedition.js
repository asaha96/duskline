import { levels, drops } from './public/campaign.js'
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function begin(g) {
  const [, mode, weather] = levels[g.wave - 1]
  const zombie = g.wave > 1 && g.roll() < 0.02
  g.mission = {
    mode: zombie ? 'zombie' : mode,
    weather,
    zombie,
    water: 0,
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
  g.graves = []
  g.drops = []
  g.hazardAt = 3.2
  g.nextTick = 0
}
export function defeat(g, m) {
  const q = g.mission
  if (q.zombie) {
    if (!g.graves.length) q.window = 90
    g.graves.push({ type: m.type, x: m.x, z: m.z })
  }
  if (m.type !== 'boss' && g.drops.length < 12 && (m.elite || g.roll() < 0.26)) {
    const k = g.roll(),
      kind = k < 0.48 ? 'heal' : k < 0.76 ? 'fury' : 'focus'
    g.drops.push({ id: ++g.uid, kind, x: m.x, z: m.z, y: g.height(m) + 0.86, ttl: 15 })
  }
}
export function updateField(g, dt) {
  const q = g.mission,
    live = g.ps.filter((p) => p.hp > 0)
  if (q.mode === 'survive') q.remaining = Math.max(0, q.remaining - dt)
  if (q.weather === 'flood') {
    q.water = Math.max(
      0,
      Math.min(2.35, (g.elapsed - 2) * 0.52, 1.6 + 1.45 * Math.sin((g.elapsed - 4) * 0.48)),
    )
    if (g.elapsed > g.nextTick) {
      g.nextTick = g.elapsed + 1
      for (const p of live) if (p.y + 0.55 < q.water) g.hurt(p, 5)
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
    if (!live.some((p) => distance(p, node) < 4)) return true
    g.event('ring', node, 0xffda78, 8)
    return false
  })
  g.drops = g.drops.filter((d) => {
    if ((d.ttl -= dt) <= 0) return false
    const owner = live.find(
      (p) => distance(p, d) < 3.25 && Math.abs(p.y + 1 - d.y) < 4 && (d.kind !== 'heal' || p.hp < p.max),
    )
    if (!owner) return true
    if (d.kind === 'heal') g.heal(owner, owner.max * 0.32)
    else owner.buff[d.kind] = 8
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
