import { hasReward, isPower, route } from './public/campaign.js'
import assert from 'node:assert/strict'
import { Game, player, take, draft } from './sim.js'
import { heroes, items } from './public/data.js'
const advance = (g, n) => {
  for (let j = 0; j < n; j++) g.step(1 / 60)
}
for (let h = 0; h < 6; h++) {
  const p = player(1, h),
    g = new Game([p], () => 0.8)
  for (let w = 1; w < 25; w++) {
    if (!hasReward(w)) continue
    let list = draft(p, w)
    assert.equal(new Set(list).size, 3)
    for (let k of list) {
      assert.equal(k === 'power' || items[k][3] === 1, isPower(w))
      assert((p.items[k] || 0) < (k === 'power' ? 1 : items[k][3]))
    }
    take(p, list[0])
  }
  for (let k = 1; k <= 3; k++) {
    g.next()
    p.input = { [k]: true }
    advance(g, 1)
    assert.equal(g.snapshot().ps[0].casts[k], 1, 'reported skill use')
    assert(p.cd[k] > 0 || (h === 5 && k === 1 && p.kills > 0), heroes[h].name + ' ability ' + k)
    if (h === 4 && k === 1) {
      advance(g, 20)
      assert(p.rope && p.y > 1)
      p.input = {}
      advance(g, 1)
      assert(!p.rope && p.vy > 0)
    }
    advance(g, 80)
    assert([p.x, p.y, p.z, p.hp, p.damage].every(Number.isFinite))
  }
}
{
  const p = player(1, 0),
    g = new Game([p], () => 0.8)
  p.input = { jump: true, w: true }
  advance(g, 90)
  assert(-p.vz > 12 && p.y > 0)
  p.input = { jump: false }
  advance(g, 1)
  p.input = { jump: true }
  advance(g, 1)
  assert(p.vy > 0)
  g.wave = 24
  g.next()
  let boss = g.ms[0]
  for (let j = 0; j < 2; j++) {
    g.hit(p, boss, 1e7)
    assert(boss.hp > 0 && boss.shield > 0)
    let hp = boss.hp
    g.hit(p, boss, 1e7)
    assert.equal(boss.hp, hp)
    assert.equal(g.mission.beacons.length, j + 1)
    advance(g, 96)
    assert(boss.shield)
    unlock(g)
  }
  g.hit(p, boss, 1e7)
  assert(boss.hp <= 0)
}
{
  const p = player(1, 1),
    q = player(2, 3),
    g = new Game([p, q])
  g.hurt(q, 1000)
  advance(g, 125)
  assert(q.hp > 0 && q.hp < q.max)
  g.hurt(p, 1000)
  q.buff = {}
  g.hurt(q, 1000)
  advance(g, 1)
  assert.equal(g.state, 'lost')
}
{
  const p = player(1, 2),
    g = new Game([p], () => 0.8)
  for (let w = 1; w <= 25; w++) {
    g.ms = []
    g.left = 0
    g.mission.remaining = 0
    g.mission.beacons = []
    advance(g, 1)
    if (w === 25) assert.equal(g.state, 'won')
    else {
      assert.equal(g.state, hasReward(w) ? 'draft' : 'travel')
      if (hasReward(w)) take(p, p.choice[0])
      else assert.equal(p.choice, null)
      g.next()
    }
  }
}
console.log('PASS · six kits, drafts, movement, boss breaks, revives, defeat and victory')
function unlock(g) {
  const p = g.ps[0]
  p.input = {}
  for (const node of g.mission.beacons) {
    p.x = node.x
    p.z = node.z
    p.vx = 0
    p.vz = 0
    advance(g, 1)
  }
  assert.equal(g.ms.find((m) => m.type === 'boss').shield, 0)
}
function mission(wave, roll = () => 0.8) {
  const g = new Game([player(1, 0)], roll)
  g.wave = wave - 1
  g.next()
  return g
}
{
  const g = mission(2),
    p = g.ps[0]
  assert.equal(g.mission.beacons.length, 3)
  for (const node of g.mission.beacons) {
    p.x = node.x
    p.z = node.z
    p.y = node.y
    advance(g, 1)
  }
  assert.equal(g.state, 'travel')
  const hunt = mission(4)
  assert.equal(hunt.ms.filter((m) => m.elite).length, 3)
  for (const m of hunt.ms.filter((m) => m.elite)) hunt.hit(hunt.ps[0], m, 1e6)
  advance(hunt, 1)
  assert.equal(hunt.drops.length, 3)
  assert.equal(hunt.state, 'draft')
  const hold = mission(9)
  hold.elapsed = 4
  advance(hold, 1)
  assert(hold.zones.some((z) => z.kind === 'acid'))
  hold.mission.remaining = 0.01
  advance(hold, 1)
  assert.equal(hold.state, 'travel')
  const port = mission(6)
  const diver = port.ps[0]
  port.ms = []
  port.left = 0
  advance(port, 120)
  assert(diver.swim && !diver.submerged && diver.hp === diver.max)
  diver.input = { slide: true, w: true }
  advance(port, 42)
  const hp = diver.hp
  assert(diver.submerged && hp < diver.max && diver.z < 14)
  advance(port, 60)
  assert(diver.hp < hp - 8)
  diver.input = { jump: true }
  advance(port, 40)
  assert(!diver.submerged && !diver.swim && diver.vy > 0)
  diver.input = {}
  advance(port, 110)
  assert(diver.swim)
  diver.z = -16
  diver.vz = 0
  diver.input = { slide: true }
  advance(port, 75)
  assert.equal(port.state, 'travel')
}
{
  const normal = mission(5)
  for (const roll of [0.49, 0.51]) {
    const g = mission(5, () => 0),
      p = g.ps[0]
    const boss = g.ms[0]
    assert.equal(g.mission.mode, 'zombie')
    assert.equal(boss.max, normal.ms[0].max * 1.5)
    g.hit(p, boss, 1e6)
    unlock(g)
    g.hit(p, boss, 1e6)
    unlock(g)
    g.hit(p, boss, 1e6)
    assert.equal(g.mission.window, 90)
    g.roll = () => roll
    g.mission.window = 0.03
    advance(g, 1)
    assert(!g.ms.some((m) => m.type === 'boss'))
    advance(g, 1)
    assert.equal(
      g.ms.some((m) => m.type === 'boss'),
      roll < 0.5,
    )
    assert.equal(g.graves.length, 0)
  }
  const g = mission(5, () => 0)
  g.left = 0
  g.ms = [g.ms[1]]
  g.hit(g.ps[0], g.ms[0], 1e6)
  g.mission.window = 0.01
  advance(g, 1)
  assert.equal(g.state, 'travel')
}
{
  const g = mission(5),
    p = g.ps[0],
    boss = g.ms[0]
  g.ms = [boss]
  const aim = () => {
    const d = Math.hypot(boss.x - p.x, boss.z - p.z)
    p.yaw = Math.atan2(boss.x - p.x, p.z - boss.z) - Math.asin(0.8 / d)
    p.pitch = Math.atan2(boss.y + 0.57 * boss.r - p.y - 1.85, Math.sqrt(d * d - 0.64))
  }
  aim()
  g.shoot(p)
  assert.equal(p.damage, 32 * 1.75)
  take(p, 'eclipse')
  g.shoot(p)
  assert.equal(p.damage, 32 * (1.75 + 2.5))
  g.hit(p, boss, 1e6)
  aim()
  assert(!g.aim(p).head)
  unlock(g)
  aim()
  assert(g.aim(p).head)
}
{
  const g = mission(1),
    p = g.ps[0]
  p.hp = 15
  g.drops = ['heal', 'fury', 'focus'].map((kind) => ({ x: p.x, y: 1, z: p.z, ttl: 15, kind }))
  advance(g, 1)
  assert.equal(g.drops.length, 0)
  assert(p.hp >= 15 + 0.32 * p.max)
  assert.equal(g.power(p, false), 2)
  assert.equal(g.power(p, true), 2)
  g.ms = []
  g.left = 1
  g.spawnIn = 20
  advance(g, 481)
  assert.equal(g.power(p, false), 1)
  assert.equal(g.power(p, true), 1)
}
console.log('PASS · missions, weather, revival window, boss weak points and pickup effects')

assert.equal(route.length, 25)
assert(route.every((d, i) => d !== route[i - 1]))
assert.equal(route.filter((_, i) => hasReward(i + 1)).length, 8)
const tram = mission(3)
tram.ms = []
tram.left = 0
tram.hazardAt = 100
const trolley = tram.mission.beacons[0]
tram.ps[0].z = 35
advance(tram, 90)
assert.equal(trolley.progress, 0)
for (let i = 0; i < 850; i++) {
  tram.ps[0].z = trolley.z
  advance(tram, 1)
}
assert.equal(tram.state, 'travel')
const hold = mission(7)
hold.ms = []
hold.left = 0
for (const a of hold.mission.beacons) {
  hold.ps[0].x = a.x
  hold.ps[0].z = a.z
  advance(hold, 250)
}
assert.equal(hold.state, 'draft')
const buffer = mission(1)
buffer.ps[0].cd[2] = 0.09
buffer.ps[0].input = { 2: true }
advance(buffer, 1)
buffer.ps[0].input = {}
advance(buffer, 9)
assert.equal(buffer.ps[0].casts[2], 1)
console.log(
  'PASS · swimming, diving, damage, escort, capture, eight upgrades, buffered abilities and three phases',
)
