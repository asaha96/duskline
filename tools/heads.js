import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
mkdirSync('dist/heads', { recursive: true })
const bundle = await build({
  stdin: {
    contents: "export {sculptHead} from './public/portrait.js'",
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
const { sculptHead } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
import { writeFileSync } from 'node:fs'
for (let i = 0; i < 6; i++) {
  const g = sculptHead(i, [1, 3, 5].includes(i), 0xffb740),
    meshes = []
  g.updateMatrixWorld()
  g.traverse((m) => {
    if (!m.isMesh) return
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld)

    const array = (a) => (a ? Array.from(a.array, (n) => Math.round(n * 1e6) / 1e6) : null)
    meshes.push([
      m.name,
      array(geo.attributes.position),
      array(geo.index),
      array(geo.attributes.color),
      m.material.color?.toArray(),
    ])
  })
  writeFileSync('dist/heads/' + i + '.json', JSON.stringify(meshes))
}
