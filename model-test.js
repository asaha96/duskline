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
console.log('PASS · 12 animated models and mesh geometry')
