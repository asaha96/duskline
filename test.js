import assert from 'node:assert/strict'
import { Game, player, take, draft } from './sim.js'
import { heroes, items } from './public/data.js'
const advance = (g, n) => {
  for (let j = 0; j < n; j++) g.step(1 / 60)
}
for (let h = 0; h < 6; h++) {
  const p = player(1, h),
    g = new Game([p])
  for (let w = 1; w < 9; w++) {
    let list = draft(p, w)
    assert.equal(new Set(list).size, 3)
    for (let k of list) {
      assert.equal(k === 'power' || items[k][3] === 1, w % 3 === 2)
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
    g = new Game([p])
  p.input = { jump: true, w: true }
  advance(g, 90)
  assert(-p.vz > 12 && p.y > 0)
  p.input = { jump: false }
  advance(g, 1)
  p.input = { jump: true }
  advance(g, 1)
  assert(p.vy > 0)
  g.wave = 8
  g.next()
  let boss = g.ms[0]
  for (let j = 0; j < 2; j++) {
    g.hit(p, boss, 1e7)
    assert(boss.hp > 0 && boss.shield > 0)
    let hp = boss.hp
    g.hit(p, boss, 1e7)
    assert.equal(boss.hp, hp)
    advance(g, 96)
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
    g = new Game([p])
  for (let w = 1; w <= 9; w++) {
    g.ms = []
    g.left = 0
    advance(g, 1)
    if (w === 9) assert.equal(g.state, 'won')
    else {
      assert.equal(g.state, 'draft')
      take(p, p.choice[0])
      g.next()
    }
  }
}
console.log('PASS · six kits, drafts, movement, boss breaks, revives, defeat and victory')
