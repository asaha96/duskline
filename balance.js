// Repeatable combat experiments against live simulation code, no rendering.
let seed = 4319
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const { Game, player, take } = await import('./sim.js')
const { heroes } = await import('./public/data.js')
export const builds = {
  marksman: 'powder powder spring spring crit power ghost comet',
  acrobat: 'boots star star haste bomb power rush storm',
  circuit: 'wire wire haste glass glass power nova storm',
}
function fight(h, build, n, crowd) {
  let ps = Array.from({ length: n }, (_, i) => player(i + 1, h))
  let g = new Game(ps, () => 0.8)
  g.wave = 24
  g.next()
  g.left = 0
  g.ms = g.ms.slice(0, 1)
  let boss = g.ms[0]
  if (crowd) {
    g.ms = []
    for (let j = 0; j < 12; j++) g.spawn('brute', Math.sin(j * 0.524) * 7, Math.cos(j * 0.524) * 7)
  }
  // Measure sustained output without deaths or summons. Movement and cooldowns stay live.
  g.spawn = () => {}
  for (let p of ps) for (let k of build.split(' ')) take(p, k)
  for (let p of ps) p.hp = p.max
  let attacks = 0,
    prevPulse = 0,
    old = g.hurt.bind(g)
  g.hurt = (p, d) => {
    old(p, d)
    p.hp = Math.max(1, p.hp)
  }
  for (let f = 0; f < 60 * 100 && g.state === 'play'; f++) {
    for (let p of ps) {
      const seal = g.mission.beacons[ps.indexOf(p) % g.mission.beacons.length]
      if (seal) {
        p.input = { w: true, jump: true, yaw: Math.atan2(seal.x - p.x, p.z - seal.z), pitch: 0 }
        continue
      }
      let m = g.near(p)[0]
      if (!m) break
      let dx = m.x - p.x,
        dz = m.z - p.z,
        d = Math.hypot(dx, dz)
      p.input = {
        fire: true,
        w: d > 7,
        d: d <= 7,
        jump: true,
        yaw: Math.atan2(dx, -dz) - Math.asin(Math.min(0.95, 0.8 / d)),
        pitch: Math.atan2(m.y - p.y - 1.85, d),
        dash: f % 90 === 1,
      }
      for (let k = 1; k <= 3; k++) if (!p.cd[k] && f % 10 === 0) p.input[k] = true
      if (h === 4 && p.rope && p.buff.swing > 1.3) p.input[1] = true
    }
    g.step(1 / 60)
    g.events.length = 0
    attacks += boss.pulse !== prevPulse && boss.pulse > 0 ? 1 : 0
    prevPulse = boss.pulse
  }
  return [g.time, ps.reduce((t, p) => t + p.taken, 0) / n, ps.reduce((t, p) => t + p.heal, 0) / n, attacks]
}
console.log('Hero / loadout    | Boss sec | Damage in | Healing | Salvos | 12 brutes sec | 4P boss sec')
for (let [h, a] of heroes.entries())
  for (let [b, build] of Object.entries(builds)) {
    let result = [...fight(h, build, 1, false), fight(h, build, 1, true)[0], fight(h, build, 4, false)[0]]
    console.log((a.name + ' ' + b).padEnd(18) + result.map((v) => v.toFixed(1).padStart(10)).join(' '))
  }
