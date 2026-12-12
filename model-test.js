import { combatDemo } from './public/combat-demo.js'
// Exercise the browser models under Node without a GPU or a DOM.
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const bundle = await build({
  stdin: {
    contents:
      "export {createHero} from './public/heroes.js'; export {createEnemy} from './public/enemies.js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  plugins: [
    {
      name: 'three',
      setup(ctx) {
        ctx.onResolve({ filter: /^\.\/three\.module\.js$/ }, () => ({
          path: fileURLToPath(import.meta.resolve('three')),
        }))
      },
    },
  ],
})
const { createHero, createEnemy } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
for (let i = 0; i < 12; i++) {
  const m = i < 6 ? createHero(i) : createEnemy(['imp', 'eye', 'brute'][i - 6] || 'boss', i - 9)
  if (i < 6) {
    const body = m.g.getObjectByProperty('isSkinnedMesh', true)
    assert(body, 'Hero must be skinned')
    const { skinIndex, skinWeight } = body.geometry.attributes
    for (let vertex = 0; vertex < skinWeight.count; vertex++) {
      let total = 0
      for (let k = 0; k < 4; k++) {
        total += skinWeight.getComponent(vertex, k)
        assert(skinIndex.getComponent(vertex, k) < body.skeleton.bones.length)
      }
      assert(Math.abs(total - 1) < 1e-5)
    }
    const twin = createHero(i)
    const other = twin.g.getObjectByProperty('isSkinnedMesh', true)
    assert.equal(body.geometry, other.geometry)
    assert.notEqual(body.skeleton.bones[0], other.skeleton.bones[0])
    const hair = m.g.getObjectByName('hair')
    assert.equal(hair.morphTargetInfluences.length, 3)
    assert.notEqual(hair.morphTargetInfluences, twin.g.getObjectByName('hair').morphTargetInfluences)
    // Drive the same counter snapshots used by the live and gallery clients.
    // A held packet must complete the move without restarting it each frame.
    const joints = ['LUpperArm', 'RUpperArm', 'RThigh', 'Spine', 'Pelvis'].map((k) => m.g.getObjectByName(k))
    const signatures = new Set()
    const casts = [0, 0, 0, 0, 0]
    const state = { ground: true, hp: 100, vx: 0, vy: 0, vz: 0, yaw: 0, casts }
    m.animate(state, 0, 1 / 60)
    for (const k of [1, 2, 3, 4, 0]) {
      casts[k]++
      const sample = []
      let largest = 0
      for (let f = 1; f <= 210; f++) {
        const prev = joints.map((b) => b.quaternion.clone())
        m.animate(state, f / 60, 1 / 60)
        joints.forEach((b, j) => {
          largest = Math.max(largest, prev[j].angleTo(b.quaternion))
          if (f % 9 === 0 && f <= 60) sample.push(...b.quaternion.toArray().map((n) => n.toFixed(2)))
        })
        assert(hair.morphTargetInfluences.every(Number.isFinite))
      }
      assert(largest < 0.91, 'Abrupt pose change for hero ' + i + ', slot ' + k + ' (' + largest + ')')
      signatures.add(sample.join(','))
      assert(!m.g.children.some((v) => v.material?.isShaderMaterial && v.visible), 'trail did not settle')
    }
    assert.equal(signatures.size, 5)
    m.animate(state, 1.82 - i * 0.53, 1 / 60)
    assert(m.g.getObjectByName('lashes').morphTargetInfluences[0] > 0.93)
    assert.equal(twin.g.getObjectByName('lashes').morphTargetInfluences[0], 0)
    const preview = { casts: [0, 0, 0, 0, 0], hp: 100, buff: {} }
    for (const hz of [30, 60, 120]) {
      for (let j = 1; j <= 4.6 * hz; j++) {
        const before = joints.map((joint) => joint.quaternion.clone())
        combatDemo(i, j / hz, (j - 1) / hz, preview)
        twin.animate(preview, j / hz, 1 / hz)
        joints.forEach((joint, k) => {
          assert(Math.abs(joint.quaternion.length() - 1) < 1e-5)
          if (j > 1) assert(before[k].angleTo(joint.quaternion) * hz <= 30.001)
        })
      }
    }
    assert(preview.casts[0] >= 6 && preview.casts[4] === 3)
    twin.dispose()
  }
  let triangles = 0
  m.g.traverse((o) => {
    if (!o.isMesh) return
    const geom = o.geometry
    for (const name of ['position', 'normal']) assert(geom.attributes[name].array.every(Number.isFinite))
    triangles += (geom.index?.count ?? geom.attributes.position.count) / 3
  })
  assert(triangles > 500)
  let changed = false
  for (let j = 0; j < 100; j++) {
    m.animate(
      {
        hp: j < 90 ? 150 : 0,
        shots: j % 12,
        ground: j < 55,
        sliding: j >= 30 && j < 45,
        vx: 8,
        vz: 4,
        vy: 2,
        pitch: 0.1,
        yaw: 0.3,
        cd: (j % 15) / 10,
        buff: {},
        rope: i === 4 && j > 55,
      },
      j / 60,
      1 / 60,
    )
    m.g.updateMatrixWorld()
    m.g.traverse((o) => {
      const mat = o.matrixWorld.elements
      assert(mat.every(Number.isFinite))
      if (o.isMesh && o.last && mat.some((n, k) => Math.abs(n - o.last[k]) > 0.0001)) changed = true
      o.last = mat.slice()
    })
  }
  assert(changed, 'missing animation on model ' + i)
  m.dispose?.()
}
console.log('PASS · 12 animated models, 18 ability poses, primary attacks, dashes and independent face rigs')
