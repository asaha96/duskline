import { begin, defeat, updateField, complete } from './expedition.js'
import { levels, chapter, route, hasReward, isPower } from './public/campaign.js'
import { heroes, items, layout, fusions } from './public/data.js'
const { sin, cos, hypot, min, max, abs, random, floor } = Math
const cap = (n, a, b) => max(a, min(n, b)),
  pos = ({ x, y, z }) => ({ x, y, z })
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const plane = (a, b) => hypot(a.x - b.x, a.z - b.z)
const speed = (p) => hypot(p.vx, p.vz)
const pick = (a) => a[floor(random() * a.length)]
export const player = (id, h) => ({
  id,
  h,
  x: 0,
  y: 0,
  z: 12,
  hp: heroes[h].hp,
  max: heroes[h].hp,
  items: {},
  kills: 0,
  damage: 0,
  heal: 0,
  taken: 0,
  cd: [0, 0, 0, 0, 0],
  shots: 0,
})
export function draft(p, w) {
  const owned = (k) => p.items[k] || 0,
    special = isPower(w)
  let pool = Object.keys(items).filter((k) => (items[k][3] === 1) === special && owned(k) < items[k][3])
  let choice = special && !owned('power') ? ['power'] : []
  if (!special && pool.some(owned) && random() < 0.7) choice.push(pick(pool.filter(owned)))
  const pairs = pool.filter(
    (k) => !owned(k) && fusions.some(([a, b]) => (a === k && owned(b)) || (b === k && owned(a))),
  )
  if (pairs.length && choice.length < 3 && random() < 0.85) choice.push(pick(pairs))
  while (choice.length < 3) {
    const remaining = pool.filter((k) => !choice.includes(k))
    if (!remaining.length) throw new Error('No upgrades left in this tier')
    choice.push(pick(remaining))
  }
  return choice
}
export function take(p, id) {
  p.items[id] = (p.items[id] || 0) + 1
  if (id === 'heart') p.max += 40
}
export class Game {
  constructor(ps, roll = Math.random) {
    this.roll = roll
    this.ps = ps
    this.wave = 0
    this.time = 0
    this.uid = 0
    this.events = []
    this.next()
  }
  next() {
    this.wave++
    this.stage = chapter(this.wave)
    this.district = route[this.wave - 1]
    this.map = layout(this.district)
    this.state = 'play'
    this.ms = []
    this.bullets = []
    this.zones = []
    this.jobs = []
    this.events = []
    this.elapsed = 0
    this.ps.forEach((p, i) =>
      Object.assign(p, {
        hp: p.max,
        x: (i - (this.ps.length - 1) / 2) * 2,
        y: 0,
        z: 14,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: 0,
        pitch: -0.12,
        ground: true,
        swim: false,
        submerged: false,
        depthTime: 0,
        drownTick: 0,
        grace: 0,
        buffer: 0,
        queue: {},
        jumps: 1,
        cd: [0, 0, 0, 0, 0],
        casts: [0, 0, 0, 0, 0],
        buff: {},
        input: {},
        pending: {},
        prev: {},
        rope: null,
        choice: null,
        revive: 0,
        slam: null,
        guard: 0,
        charge: 0,
        stored: 0,
      }),
    )
    const n = this.ps.length
    begin(this)
    if (this.mission.water)
      for (const p of this.ps) {
        p.y = this.mission.water - 1.24
        p.swim = true
        p.ground = false
      }
    const boss = ['boss', 'zombie'].includes(this.mission.mode)
    this.left = boss ? 4 + this.stage + n : 7 + Math.floor(this.wave * 0.52) + 2 * (n - 1) + this.stage
    if (['salvage', 'capture', 'escort', 'relay'].includes(this.mission.mode)) this.left = 4 + this.stage + n
    this.spawnIn = 1.5
    if (boss) this.spawn('boss', 0, -13)
    if (this.mission.mode === 'hunt')
      for (const [x, z] of [
        [-23, 6],
        [0, -26],
        [23, 6],
      ])
        this.spawn('brute', x, z, true)
    for (let i = 0; i < min(4, this.left); i++) this.spawn('imp', i * 5 - 5, -3 - abs(i - 1) * 2)
    this.left -= 4
  }
  spawn(type, x, z, elite = false) {
    let b = type === 'boss',
      s = this.stage,
      w = this.wave
    let hp = b
      ? [2080, 3460, 4980, 6820, 9050][s] *
        (this.mission.zombie ? 1.5 : 1) *
        (1 + 0.95 * (this.ps.length - 1))
      : { imp: 63, eye: 87, brute: 179 }[type] *
        (1 + 0.14 * (w - 1)) *
        (elite ? 2.25 : 1) *
        (1 + 0.16 * (this.ps.length - 1))
    this.ms.push({
      id: ++this.uid,
      type,
      phase: 0,
      elite,
      x,
      z,
      y: b ? 3 : type === 'eye' ? 5 : 1.15,
      hp,
      max: hp,
      r: b ? 2.6 : type === 'brute' ? 1.55 : 1,
      cd: b ? 2 : 1 + random(),
      pulse: 0,
    })
  }
  snapshot() {
    return {
      state: this.state,
      wave: this.wave,
      stage: this.stage,
      district: this.district,
      mission: this.mission,
      drops: this.drops,
      elapsed: this.elapsed,
      time: this.time,
      left: this.left,
      ps: this.ps.map(({ input, pending, prev, ...p }) => p),
      ms: this.ms,
      bullets: this.bullets,
      zones: this.zones,
      events: this.events.splice(0),
    }
  }
  event(t, a, c, r = 1, b = null, n = 0, id = 0) {
    if (this.events.length < 240) this.events.push({ t, ...pos(a), c, r, b: b && pos(b), n, id })
  }
  later(t, fn) {
    this.jobs.push({ t, fn })
  }
  near(a, r = 100) {
    return this.ms.filter((m) => m.hp > 0 && dist(m, a) < r + m.r).sort((u, v) => dist(u, a) - dist(v, a))
  }
  zone(a, r, delay, c, fn, kind = 'blast') {
    const z = { ...pos(a), r, ttl: delay, max: delay, c, kind, id: ++this.uid }
    this.zones.push(z)
    this.later(delay, () => {
      this.event('ring', a, c, r)
      fn()
    })
  }
  heal(p, n) {
    if (p.hp > 0) {
      let h = min(p.max - p.hp, n)
      p.hp += h
      p.heal += h
    }
  }
  hurt(p, n) {
    if (p.hp <= 0 || p.buff.inv || p.buff.wind || p.buff.immune) return
    const b = p.buff
    if (b.parry) {
      b.parry = 0
      b.inv = 0.8
      p.cd[1] = 0
      this.area(p, p, 15, 310)
      return
    }
    if (b.guard) {
      p.stored += n
      return
    }
    n = (n * (1 + this.stage * 0.16)) / (1 + 0.25 * (p.items.shell || 0))
    p.hp = max(0, p.hp - n)
    p.taken += n
    b.immune = 0.38
    this.event('hurt', p, 0xff4444, 1, null, n, p.id)
    if (!p.hp) p.rope = null
  }
  hit(p, m, n, c = heroes[p.h].color) {
    if (!m || m.hp <= 0) return
    if (m.type === 'boss') {
      if (m.shield > 0) return
      // Movement gates prevent a single volley from skipping a phase.
      const threshold = (m.max * (2 - m.phase)) / 3
      if (m.phase < 2 && m.hp - n <= threshold) {
        n = m.hp - threshold
        m.phase++
        m.shield = 1
        m.pulse = 0
        m.cd = 1.55
        m.x = m.phase === 1 ? -9 : 9
        m.z = m.phase === 1 ? -19 : 19
        m.y = 5
        const seals =
          m.phase === 1
            ? [[0, -9]]
            : [
                [-19, 0],
                [19, 0],
              ]
        this.mission.beacons = seals.map(([x, z], id) => ({
          id: 100 * m.phase + id,
          seal: true,
          x,
          z,
          y: this.height({ x, z }),
        }))
        this.event('phase', m, 0xffcd68, 13, null, m.phase)
        for (const q of this.ps) if (q.hp > 0) this.strike(pos(q), 5, 1.65, 19, 'nova')
      }
    }
    p.damage += min(n, m.hp)
    m.hp -= n
    this.event('hit', m, c, m.r, null, Math.round(n), p.id)
    if (m.hp <= 0) {
      p.kills++
      defeat(this, m)
      this.event('kill', m, c, m.r)
      return true
    }
  }
  power(p, skill = true) {
    let i = p.items
    return (
      ((skill ? p.buff.focus : p.buff.fury) ? 2 : 1) *
      (1 +
        0.22 * (i.powder || 0) +
        (skill ? 0.35 * (i.glass || 0) : 0) +
        (i.rush ? min(0.65, speed(p) * 0.028) : 0))
    )
  }
  area(p, a, r, n, c = heroes[p.h].color, fx = true) {
    if (fx) this.event('ring', a, c, r)
    for (let m of this.near(a, r)) this.hit(p, m, n * this.power(p), c)
  }
  beam(p, m, n, from = p, c = heroes[p.h].color) {
    if (!m || m.hp <= 0) return
    this.event('beam', { ...from, y: from.y + (from === p ? 1.4 : 0) }, c, 1, m, 0, p.id)
    return this.hit(p, m, n * this.power(p), c)
  }
  lightning(p, count, damage, where = p) {
    let a = this.near(where, 48)
    for (let j = 0; j < count; j++)
      this.later(j * 0.1, () => {
        let m = a[j % a.length]
        if (!m || m.hp <= 0) m = this.near(where, 48)[0]
        if (m) this.beam(p, m, damage, { ...m, y: m.y + 24 }, 0x87ffff)
      })
  }
  // Use the same offset, pitch and follow distance as the shoulder camera.
  aim(p) {
    let f = cos(p.pitch),
      sx = sin(p.yaw),
      cz = cos(p.yaw),
      dx = sx * f,
      dy = sin(p.pitch),
      dz = -cz * f
    let x = p.x + cz * 0.8 - dx * 4,
      y = p.y + 1.85 - dy * 4,
      z = p.z + sx * 0.8 - dz * 4
    let point = (t) => ({ x: x + dx * t, y: y + dy * t, z: z + dz * t })
    let all = []
    for (let m of this.ms) {
      if (m.hp <= 0) continue
      let t = (m.x - x) * dx + (m.y - y) * dy + (m.z - z) * dz
      if (t < 2) continue
      let err = dist(m, point(t)) / m.r
      if (err < 1.1 + t * 0.012 + (t < 8 ? 0.55 : 0) + (p.h === 2 ? 0.08 * t : 0)) all.push({ m, t, err })
    }
    all.sort((a, b) => a.err - b.err || a.t - b.t)
    let m = all[0]?.m
    const head =
      m?.type === 'boss' &&
      !m.shield &&
      dist({ ...m, y: m.y + 0.57 * m.r }, point(all[0].t + dy * 0.57 * m.r)) < m.r * 0.44
    return {
      m,
      head,
      to: m ? pos(m) : point(dy < -0.1 ? min(32, abs(y / dy)) : 32),
      end: point(75),
      dx,
      dy,
      dz,
    }
  }
  shoot(p) {
    const { m, end, head } = this.aim(p),
      { h, items: i } = p,
      c = heroes[h].color,
      from = { ...pos(p), y: p.y + 1.4 }
    p.cd[0] =
      [0.31, 0.095, 0.68, 0.44, 0.155, 0.36][h] /
      (1 + 0.25 * (i.spring || 0) + (h === 1 && !p.ground ? 0.35 : 0))
    p.shots++
    p.casts[0]++
    this.event('shot', from, c, h, m || end, 0, p.id)
    let n = [32, 11, 66, 44, 15, 35][h] * this.power(p, false)
    if (!h && p.shots % (i.power ? 3 : 6) === 0) n *= 2
    if (h === 4) n *= 1 + min(0.6, speed(p) * 0.025)
    if (random() < (i.crit || 0) * 0.2) n *= 2
    let targets = m ? [m] : []
    if (h === 5 || h === 2) {
      const r = h === 5 ? 6 : 10
      for (let a of this.near(p, r))
        if (a !== m && (a.x - p.x) * sin(p.yaw) - (a.z - p.z) * cos(p.yaw) > -1) targets.push(a)
      this.event('slash', from, c, h === 5 ? 5 : 2)
    }
    for (let a of targets) {
      let damage = n * (a !== m ? 0.75 : 1)
      if (h === 2 && dist(a, p) < 11) damage *= 1.25
      if (h === 5 && dist(a, p) < 7) damage *= 1.24
      if (a === m && head) {
        damage *= i.eclipse ? 2.5 : 1.75
        this.event('critical', a, 0xffdc67, a.r, null, Math.round(damage), p.id)
      }
      this.hit(p, a, damage)
      if (h === 3) this.areaRaw(p, a, 4, damage * 0.48, c, a)
      if (a !== targets[0]) continue
      if (i.fang && i.heart && !p.buff.pact && p.hp >= p.max) {
        p.buff.pact = 2
        this.area(p, p, 12, 75, 0xff655c)
      }
      if (i.fang) {
        let v = min(p.charge, damage * i.fang * 0.06)
        this.heal(p, v)
        p.charge -= v
      }
      if (i.wire) {
        let nearby = this.near(a, 16)
          .filter((x) => x !== a)
          .slice(0, i.wire)
        for (let other of nearby) {
          this.event('beam', a, 0x66ffff, 1, other)
          this.hit(p, other, damage * 0.4, 0x66ffff)
        }
        if (!nearby.length) this.hit(p, a, damage * 0.15, 0x66ffff)
      }
      if (p.buff.storm) {
        p.buff.storm = 0
        this.lightning(p, 5, 35, a)
        if (i.wire) for (let q of this.near(a, 18).slice(0, 4)) this.beam(p, q, 80, a, 0x88ffff)
      }
      if (i.comet) {
        let center = pos(a)
        this.later(0.24, () => {
          this.event('beam', { ...center, y: center.y + 22 }, 0xff8348, 2, center)
          this.areaRaw(p, center, 6, damage * 0.48, 0xff8348)
        })
      }
      if (i.ghost && i.spring)
        this.later(0.29, () => {
          this.event('beam', { ...from, x: from.x + 2 }, 0xdfbcff, 1, a)
          this.hit(p, a, damage * 0.18, 0xdfbcff)
        })
      if (i.ghost || (h === 5 && i.power))
        this.later(0.16, () => {
          this.event('beam', { ...from, x: from.x - 2 }, 0xdfbcff, 1, a)
          this.hit(p, a, damage * ((i.ghost ? 0.4 : 0) + (h === 5 && i.power ? 0.4 : 0)), 0xdfbcff)
        })
    }
  }
  areaRaw(p, a, r, n, c, skip) {
    this.event('ring', a, c, r)
    for (let m of this.near(a, r)) if (m !== skip) this.hit(p, m, n, c)
  }
  skill(p, k) {
    const { h, items: i, buff: b } = p,
      hero = heroes[h],
      c = hero.color,
      { dx, dy, dz, to } = this.aim(p),
      a = pos(p)
    const push = (v, y) => {
      p.vx = sin(p.yaw) * v
      p.vz = -cos(p.yaw) * v
      p.vy = y
      p.ground = false
    }
    const blink = (d, damage) => {
      p.x = cap(p.x + dx * d, -36, 36)
      p.z = cap(p.z + dz * d, -36, 36)
      p.y = cap(max(p.y + dy * d, this.height(p)), 0, 25)
      b.inv = 0.4
      this.event('beam', a, c, 3, p)
      if (damage)
        for (let m of this.near(a, d + 5)) {
          let t = cap((m.x - a.x) * dx + (m.z - a.z) * dz + (m.y - a.y) * dy, 0, d)
          if (dist(m, { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t }) < m.r + 3.5) {
            if (this.beam(p, m, damage, a)) p.cd[1] = 0
            if (i.power) this.later(0.2, () => this.beam(p, m, damage * 0.4, a))
          }
        }
    }
    const well = (center) => {
      let r = i.power ? 14 : 10
      this.zone(center, r, 3, c, () => this.area(p, center, r, 70), 'well')
      for (let j = 0; j < 12; j++)
        this.later(j * 0.24, () => {
          for (let m of this.near(center, r)) {
            if (m.type !== 'boss') for (let key of ['x', 'y', 'z']) m[key] += (center[key] - m[key]) * 0.32
            this.hit(p, m, 12 * this.power(p))
          }
        })
    }
    p.cd[k] = hero.kit[k][3]
    p.casts[k]++
    if (k === 1)
      switch (h) {
        case 0: {
          let fire = () => {
            let list = this.near(p, 45).slice(0, 6)
            list.forEach((m) => this.beam(p, m, list.length === 1 ? 165 : 95))
          }
          fire()
          if (i.power) this.later(0.22, fire)
          break
        }
        case 1:
          push(10, 24)
          b.hover = 3
          if (i.power) this.lightning(p, 4, 46)
          break
        case 2:
          push(42, 3)
          b.train = 0.38
          b.inv = 0.5
          p.struck = []
          break
        case 3:
          well(to)
          break
        case 4: {
          let reach = 17
          p.rope = { x: p.x + sin(p.yaw) * reach, z: p.z - cos(p.yaw) * reach, y: max(17, p.y + 9 + dy * 9) }
          p.rope.len = dist(p, p.rope)
          b.swing = 2
          p.vy = max(10, p.vy)
          p.vx += sin(p.yaw) * 9
          p.vz -= cos(p.yaw) * 9
          p.ground = false
          break
        }
        case 5:
          blink(14, 168)
          break
      }
    if (k === 2)
      switch (h) {
        case 0:
          push(28, 4)
          b.inv = 0.55
          p.shots = 5
          this.zone(a, 8, 0.7, c, () => this.area(p, a, 8, 170))
          break
        case 1:
          this.zone(a, 12, 5, 0x71ffb3, () => {}, 'heal')
          for (let j = 0; j < 10; j++)
            this.later(j * 0.5, () => {
              for (let q of this.ps) if (dist(q, a) < 13) this.heal(q, 10)
              if (i.power) this.area(p, a, 12, 25)
            })
          break
        case 2:
          b.guard = 3
          p.stored = 0
          this.later(3, () => this.area(p, p, 13, 130 + min(300, p.stored * 3)))
          break
        case 3:
          blink(12)
          this.area(p, a, 7, 100)
          this.area(p, p, 7, 100)
          if (i.power) well(a)
          break
        case 4:
          p.slam = 125 + min(210, speed(p) * 7)
          p.rope = null
          push(26, -max(20, p.y * 1.4))
          b.inv = 0.5
          break
        case 5:
          b.parry = 1
          break
      }
    if (k === 3)
      switch (h) {
        case 0:
          for (let j = 0; j < 3; j++)
            this.later(j * 0.45, () => {
              for (let m of this.near(p, 52)) this.beam(p, m, 128, { ...m, y: m.y + 23 })
            })
          break
        case 1:
          for (let j = 0; j < 8; j++) this.later(j * 0.5, () => this.lightning(p, 1, 105))
          break
        case 2:
          push(14, 24)
          b.inv = 1.7
          p.slam = 410
          this.later(0.65, () => {
            if (p.slam) p.vy = -36
          })
          break
        case 3:
          for (let j = 0; j < 9; j++)
            this.later(j * 0.32, () => {
              for (let m of this.near(p, 24)) {
                this.hit(p, m, 54 * this.power(p), c)
                this.event('beam', m, c, 1, p)
                this.heal(p, 3)
              }
            })
          break
        case 4:
          b.wind = 5
          push(28, 10)
          break
        case 5:
          b.inv = 2
          for (let j = 0; j < 16; j++)
            this.later(j * 0.11, () => {
              let list = this.near(p, 44).slice(0, 8),
                m = list[j % list.length]
              if (m)
                this.beam(p, m, 44, { x: m.x + random() * 10 - 5, y: m.y + 5, z: m.z + random() * 12 - 6 })
            })
          break
      }
  }
  height(p) {
    let y = 0
    for (let [x, z, w, l, h] of this.map.blocks)
      if (abs(p.x - x) < w / 2 + 0.28 && abs(p.z - z) < l / 2 + 0.28) y = h
    return y
  }
  move(p, dt) {
    let { prev, buff: b, items: i, h } = p,
      u = { ...p.input, ...p.pending }
    p.pending = {}
    let c = heroes[h].color
    if (p.hp <= 0) {
      if (this.ps.some((q) => q.hp > 0 && dist(p, q) < 5)) p.revive += dt
      else p.revive = 0
      if (p.revive > 2) {
        p.hp = p.max * 0.5
        b.inv = 2
        p.revive = 0
      }
      return
    }
    for (let key in b) b[key] = max(0, b[key] - dt)
    for (let j = 0; j < 5; j++)
      p.cd[j] = max(
        0,
        p.cd[j] - dt * (j === 0 ? 1 : (1 + 0.3 * (i.haste || 0)) * (j === 4 && i.rush ? 2 : 1)),
      )
    p.charge = min(18, p.charge + dt * 18)
    if (!p.submerged) this.heal(p, dt * (0.8 + 2 * (i.heart || 0)))
    p.yaw = u.yaw ?? p.yaw
    p.pitch = u.pitch ?? p.pitch
    let sx = sin(p.yaw),
      cz = cos(p.yaw),
      f = +!!u.w - +!!u.s,
      r = +!!u.d - +!!u.a
    let l = hypot(f, r) || 1,
      x = (f * sx + r * cz) / l,
      z = (-f * cz + r * sx) / l
    let v = (h === 2 ? 8.5 : 10) * (1 + 0.15 * (i.boots || 0))
    const depth = this.mission.water - p.y
    const swim = depth > 1.04 && this.mission.water - this.height(p) > 1.26 && !p.slam && !p.rope && !b.hover
    if (swim && !p.swim) this.event('splash', p, 0xb6f8ff, 3)
    p.swim = swim
    p.grace = p.ground ? 0.09 : max(0, p.grace - dt)
    p.buffer = u.jump && !prev.jump ? 0.115 : max(0, p.buffer - dt)
    if (!swim && u.slide && !prev.slide && p.ground && !b.skid) {
      let s = speed(p)
      if (s > 4) {
        let boost = min(33, s + 8) / s
        p.vx *= boost
        p.vz *= boost
        b.skid = 1.2
      }
    }
    if (!swim && u.slide && !p.ground && !p.rope && !p.slam && !u.jump) p.vy = max(-36, p.vy - 65 * dt)
    p.sliding = !!(!swim && u.slide && p.ground && !u.jump && speed(p) > 5)

    if (!swim && ((u.jump && p.ground) || (p.buffer && (p.grace || p.jumps > 0)))) {
      if (!p.ground && !p.grace) p.jumps--
      p.buffer = p.grace = 0
      p.vy = 12.5
      p.ground = false
      if (f || r) {
        let gain = max(0, (v * 2.4 - speed(p)) * 0.17)
        p.vx += x * gain
        p.vz += z * gain
      }
    }
    if (u.dash && !p.cd[4] && !prev.dash) {
      if (i.rush && i.boots && speed(p) > 12) this.area(p, p, 12, 115, 0xffea82)
      p.cd[4] = 2.2
      p.casts[4]++
      b.inv = 0.24
      b.dash = 0.18
      p.vx = (x || z ? x : sx) * 35
      p.vz = (x || z ? z : -cz) * 35
      p.vy = max(p.vy, 2)
      this.event('ring', p, c, 3)
      if (i.storm) b.storm = 20
      if (i.bomb) {
        let a = pos(p)
        if (i.haste) this.later(0.95, () => this.area(p, a, 12, 85, 0xff9146))
        this.zone(a, 10, 0.55, 0xff9a45, () => this.area(p, a, 10, 110 * i.bomb))
      }
    }
    for (let k = 1; k <= 3; k++) {
      p.queue[k] = u[k] && !prev[k] ? 0.155 : max(0, (p.queue[k] || 0) - dt)
      if (p.queue[k] && !p.cd[k] && !p.slam) {
        this.skill(p, k)
        p.queue[k] = 0
      }
    }
    if (u.fire && !p.cd[0]) this.shoot(p)
    if (i.nova && !b.nova) {
      this.area(p, p, 18, 155)
      b.nova = 4
      if (i.glass) {
        let center = pos(p)
        for (let a of this.near(p, 18))
          if (a.type !== 'boss') {
            a.x += (p.x - a.x) * 0.45
            a.z += (p.z - a.z) * 0.45
          }
        this.later(0.35, () => this.area(p, center, 18, 85, 0xffcf65))
      }
    }
    if (b.train) {
      for (let m of this.near(p, 4))
        if (!p.struck.includes(m.id)) {
          p.struck.push(m.id)
          this.hit(p, m, 190 * this.power(p))
        }
      if (i.power && b.train <= dt) this.area(p, p, 10, 140)
    }
    if ((b.wind || (p.rope && i.power)) && !b.spark) {
      this.lightning(p, 1, b.wind ? 36 : 24)
      b.spark = 0.25
    }
    if (p.rope && (!u[1] || !b.swing)) {
      p.rope = null
      p.vy = max(7, p.vy)
      p.cd[1] = 0.65
      p.vx *= 1.12
      p.vz *= 1.12
    }
    if (p.rope) {
      const a = p.rope,
        len = dist(p, a) || 1
      a.len = max(9, a.len - dt * 5)
      const force = 28 + max(0, len - a.len) * 65
      for (let k of ['x', 'y', 'z']) p['v' + k] += ((a[k] - p[k]) / len) * force * dt
      p.vx += x * 23 * dt
      p.vz += z * 23 * dt
    } else if (!b.train && !b.dash && !p.slam) {
      if (swim) {
        const gain = 1 - Math.exp(-dt * 6.8)
        p.vx += (x * v * 0.86 - p.vx) * gain
        p.vz += (z * v * 0.86 - p.vz) * gain
      } else if (p.sliding) {
        p.vx *= 1 - 0.46 * dt
        p.vz *= 1 - 0.46 * dt
      } else if (p.ground) {
        let t = min(1, dt * 13)
        p.vx += (x * v - p.vx) * t
        p.vz += (z * v - p.vz) * t
      } else if (f || r) {
        let add = cap(v * 1.16 - x * p.vx - z * p.vz, 0, dt * 38)
        p.vx += x * add
        p.vz += z * add
        let drift = (p.vx * z - p.vz * x) * dt * 2
        p.vx -= drift * z
        p.vz += drift * x
      }
    }
    if (speed(p) > 43) {
      let t = 43 / speed(p)
      p.vx *= t
      p.vz *= t
    }
    if (swim && !p.rope && !p.slam && !b.hover) {
      // A critically damped spring settles the shoulders just under the waves.
      if (u.jump && depth < 1.72) {
        p.vy = 13
        p.swim = false
        p.jumps = 1
        p.buffer = 0
      } else if (u.slide || u.jump) p.vy += ((u.jump ? 7 : -5) - p.vy) * (1 - Math.exp(-10 * dt))
      else p.vy += ((depth - 1.24) * 43 - 13 * p.vy) * dt
    } else p.vy -= dt * (b.hover && p.vy < 0 ? 2 : this.mission.weather === 'drift' ? 17 : 29)
    if (b.hover) p.vy = max(-2, p.vy)
    if (!b.dash && !b.train && !p.rope && speed(p) > v * 2.4) {
      p.vx *= 1 - dt * 0.7
      p.vz *= 1 - dt * 0.7
    }
    for (let k of ['x', 'z']) {
      const old = p[k]
      p[k] = cap(old + p['v' + k] * dt, -56.7, 56.7)
      if (this.height(p) > p.y + 0.12) {
        p[k] = old
        p['v' + k] = 0
        if (u.jump && !prev.jump && !p.ground) {
          p.vy = 14
          p['v' + k] = -Math.sign(k === 'x' ? x : z) * 11
        }
      }
    }
    p.y = min(30, p.y + p.vy * dt)
    if (p.y >= 30) p.vy = min(0, p.vy)
    let floor = this.height(p)
    if (p.y <= floor) {
      if (!p.ground && p.vy < -6 && i.star && !b.star) {
        this.area(p, p, 10, i.star * 95)
        b.star = 2
        if (i.comet) {
          let a = pos(p)
          this.later(0.3, () => this.area(p, a, 16, 110, 0xfba653))
        }
      }
      p.y = floor
      p.ground = true
      p.vy = 0
      p.jumps = 1 + (i.boots || 0)
      if (p.slam) {
        let n = p.slam,
          a = pos(p)
        p.slam = 0
        this.area(p, p, h === 2 ? 20 : 12, n)
        if (i.power && h === 2) this.later(0.4, () => this.area(p, a, 20, n * 0.68))
        if (i.power && h === 4) {
          p.cd[1] = 0
          p.vy = 18
          p.ground = false
        }
      }
      if (!swim && !b.pad && this.map.pads.some(([x, z]) => hypot(p.x - x, p.z - z) < 2.75)) {
        p.vy = 27
        p.ground = false
        b.pad = 1
        this.event('ring', p, 0x6bffe0, 4)
      }
    } else p.ground = false
    p.prev = u
  }
  mob(m, dt) {
    let p = this.ps.filter((q) => q.hp > 0).sort((a, b) => dist(a, m) - dist(b, m))[0]
    if (!p) return
    let boss = m.type === 'boss',
      eye = m.type === 'eye',
      big = m.type === 'brute',
      d = plane(p, m) || 0.01
    let v = (boss ? 3 : eye ? 4 : big ? 4.5 : 5.6) * (1 + this.stage * 0.11)
    let approach = d > (boss ? 11 : eye ? 14 : 1.4) ? 1 : eye || boss ? -0.3 : 0
    let dx = (p.x - m.x) / d,
      dz = (p.z - m.z) / d
    m.yaw = Math.atan2(dx, dz)
    if (boss && m.phase && !m.shield) {
      const orbit = m.phase === 1 ? 4 : -6
      m.x = cap(m.x + dz * orbit * dt, -49, 49)
      m.z = cap(m.z - dx * orbit * dt, -49, 49)
    }
    m.x += dx * v * approach * dt
    m.z += dz * v * approach * dt
    for (let a of this.ms)
      if (m !== a) {
        let l = plane(a, m) || 0.01
        if (l < (a.r + m.r) * 0.9) {
          m.x += ((m.x - a.x) / l) * dt * 3
          m.z += ((m.z - a.z) / l) * dt * 3
        }
      }
    let alt = max(this.height(m), p.y) + (boss ? 3.1 : eye ? 4.6 : m.r) + sin(this.time * 3 + m.id) * 0.22
    m.y += cap(alt - m.y, -6 * dt, 8 * dt)
    if (boss && m.shield) {
      if ((m.cd -= dt) <= 0) {
        m.cd = 2.35
        this.strike(pos(p), 4, 1.22, 17, 'nova')
      }
      return
    }
    m.cd -= dt
    if (m.cd > 0) return
    const fire = (angle, v, vy = 0) =>
      this.bullets.push({ ...pos(m), vx: sin(angle) * v, vy, vz: cos(angle) * v, life: 5, id: ++this.uid })
    if (boss || eye) {
      m.cd = boss ? 2.45 - 0.36 * m.phase - this.stage * 0.09 : 2.3
      let angle = Math.atan2(dx, dz)
      for (let j = boss ? -2 : 0; j <= (boss ? 2 : 0); j++)
        fire(angle + j * 0.16, 15, ((p.y + 0.9 - m.y) / max(4, d)) * 15)
      if (boss) {
        m.pulse++
        for (const q of this.ps) if (q.hp > 0) this.strike(pos(q), 4 + this.stage * 0.36, 1.23, 25)
        if (m.phase === 1) {
          // Alternating sweep, with a safe lane on the opposite side.
          const theta = this.stage * 0.64 + (m.pulse % 2) * 1.571
          for (let j = -5; j <= 5; j++)
            if (j !== 0) {
              const drift = 4 * Math.sign(j)
              this.strike(
                {
                  x: p.x + cos(theta) * 5 * j - sin(theta) * drift,
                  z: p.z + sin(theta) * 5 * j + cos(theta) * drift,
                  y: p.y,
                },
                3.1,
                1.25 + j * 0.065,
                21,
                this.stage === 1 ? 'storm' : 'nova',
              )
            }
        } else if (m.phase === 2) {
          const slots = 10 + this.stage * 2
          for (let j = 0; j < slots - 3; j++) {
            const a = m.pulse * 1.37 + (j * 2 * Math.PI) / slots
            this.strike(
              { x: p.x + 11 * sin(a), z: p.z + 11 * cos(a), y: p.y },
              3.6,
              1.05 + j * 0.062,
              23,
              'nova',
            )
          }
          if (this.stage === 4 && m.pulse % 2)
            for (let i = -3; i <= 3; i++)
              this.strike({ x: p.x + 6 * i, y: p.y, z: p.z }, 3.2, 1.84, 23, 'storm')
        }
        if (m.pulse % 2 === 0)
          for (let j = 0; j < 16; j++) fire((j * Math.PI) / 8 + m.pulse * 0.3, 11 + m.phase * 1.6, -1)
      }
    } else if (d < (big ? 5 : 2.8) && abs(m.y - p.y) < 4) {
      this.strike({ ...pos(m), y: p.y }, big ? 6 : 3.3, big ? 0.9 : 0.55, big ? 24 : 13)
      m.cd = big ? 2.2 : 1.45
    }
  }
  strike(a, r, t, n, kind = 'danger') {
    this.zone(
      a,
      r,
      t,
      { acid: 0x95ff54, storm: 0x73cfff, nova: 0xffad54 }[kind] || 0xff304c,
      () => {
        this.event('burst', a, kind === 'acid' ? 0x91ff47 : kind === 'storm' ? 0x74deff : 0xff6330, r)
        for (let p of this.ps) if (plane(a, p) < r && abs(p.y - a.y) < 3) this.hurt(p, n)
      },
      kind,
    )
  }
  step(dt) {
    if (this.state !== 'play') return
    this.time += dt
    this.elapsed += dt
    this.zones = this.zones.filter((z) => (z.ttl -= dt) > 0)
    let jobs = this.jobs
    this.jobs = []
    for (let j of jobs) {
      if ((j.t -= dt) <= 0) j.fn()
      else this.jobs.push(j)
    }
    for (let p of this.ps) this.move(p, dt)
    this.ms = this.ms.filter((m) => m.hp > 0)
    updateField(this, dt)
    for (let m of this.ms) this.mob(m, dt)
    this.bullets = this.bullets.filter((b) => {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      for (let p of this.ps)
        if (p.hp > 0 && hypot(p.x - b.x, p.y + 1 - b.y, p.z - b.z) < 1.2) {
          this.hurt(p, 14)
          return false
        }
      return (b.life -= dt) > 0 && b.y > 0
    })
    if (this.mission.mode === 'survive' && this.mission.remaining > 3 && this.ms.length < 6)
      this.left = max(1, this.left)
    if (this.left > 0 && (this.spawnIn -= dt) <= 0) {
      const angle = random() * 6.28
      this.spawn(
        pick(this.wave === 1 ? ['imp', 'eye'] : ['imp', 'imp', 'brute', 'eye']),
        sin(angle) * 40,
        cos(angle) * 40,
      )
      this.left--
      this.spawnIn = 1.35 / (1 + 0.18 * (this.ps.length - 1))
    }
    if (this.ps.every((p) => p.hp <= 0)) this.state = 'lost'
    else if (complete(this)) {
      this.state = this.wave === levels.length ? 'won' : hasReward(this.wave) ? 'draft' : 'travel'
      if (this.state === 'draft') for (let p of this.ps) p.choice = draft(p, this.wave)
    }
  }
}
