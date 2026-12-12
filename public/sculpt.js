// Parametric, indexed surfaces. Each moving joint is baked into a shaded mesh
// and an optional luminous mesh. Instances share the finished geometry.
import * as T from './three.module.js'
const TAU = Math.PI * 2
export const node = (parent, name, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const paint = new T.MeshPhongMaterial({
  vertexColors: true,
  specular: 0x27212a,
  shininess: 29,
  side: T.DoubleSide,
})
const light = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const sphere = new T.SphereGeometry(1, 26, 18),
  bead = new T.SphereGeometry(1, 14, 10),
  jewel = new T.OctahedronGeometry(1)
function put(parent, geo, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, lit = false) {
  const part = new T.Mesh(geo, lit ? light : paint)
  part.position.set(x, y, z)
  part.rotation.set(rx, ry, rz)
  part.scale.set(w, h, d)
  part.userData.tint = new T.Color(color)
  parent.add(part)
  return part
}
export function oval(g, c, x, y, z, w, h, d, ...args) {
  return put(g, Math.max(w, h, d) < 0.115 ? bead : sphere, c, x, y, z, w, h, d, ...args)
}
export const gem = (g, c, ...args) => put(g, jewel, c, ...args)
export function hoop(g, c, x, y, z, r, t, rx = 0, ry = 0, rz = 0, lit = false) {
  return put(g, new T.TorusGeometry(r, t, 8, 36), c, x, y, z, 1, 1, 1, rx, ry, rz, lit)
}
function surface(n, k, fn) {
  const pos = [],
    idx = []
  for (let j = 0; j < k; j++)
    for (let i = 0; i < n; i++) {
      pos.push(...fn((i * TAU) / n, j))
      if (j === k - 1) continue
      const a = j * n + i,
        b = j * n + ((i + 1) % n)
      idx.push(a, b, a + n, b, b + n, a + n)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
// Stations are [height, half-width, half-depth, center-z, center-x].
export function form(g, c, stations, n = 24, lit = false) {
  const rows = stations.slice()
  let a = rows[0],
    b = rows.at(-1)
  rows.unshift([a[0], 0.0001, 0.0001, a[3], a[4]])
  rows.push([b[0], 0.0001, 0.0001, b[3], b[4]])
  const geo = surface(n, rows.length, (t, j) => {
    const [y, rx, rz = rx, z = 0, x = 0] = rows[j]
    return [x + Math.sin(t) * rx, y, z + Math.cos(t) * rz]
  })
  return put(g, geo, c, 0, 0, 0, 1, 1, 1, 0, 0, 0, lit)
}
// Radius can taper to a fine tip along a curved spine.
export function sweep(g, c, points, start, end = start, lit = false, sides = 9) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const steps = (points.length - 1) * 4
  const frames = curve.computeFrenetFrames(steps, false)
  const samples = curve.getSpacedPoints(steps)
  const geo = surface(sides, steps + 1, (angle, k) => {
    const r = start + ((end - start) * k) / steps
    return samples[k]
      .clone()
      .addScaledVector(frames.normals[k], Math.sin(angle) * r)
      .addScaledVector(frames.binormals[k], Math.cos(angle) * r)
      .toArray()
  })
  // Reverse the swept winding so the highlights stay on the outside.
  const index = geo.index.array
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i]
    index[i] = index[i + 1]
    index[i + 1] = j
  }
  geo.computeVertexNormals()
  return put(g, geo, c, 0, 0, 0, 1, 1, 1, 0, 0, 0, lit)
}
export function plate(g, c, points, z, depth = 0.025, lit = false, bevel = 0.006) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  return put(
    g,
    new T.ExtrudeGeometry(shape, { depth, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel }),
    c,
    0,
    0,
    z,
    1,
    1,
    1,
    0,
    0,
    0,
    lit,
  )
}
export function bake(group) {
  const mesh = group.children.filter((o) => o.isMesh)
  for (let o of group.children) if (o.isGroup) bake(o)
  for (const material of [paint, light]) {
    const pos = [],
      norm = [],
      color = [],
      index = []
    const v = new T.Vector3(),
      normalMatrix = new T.Matrix3()
    for (let o of mesh) {
      if (o.material !== material) continue
      const g = o.geometry,
        { position, normal } = g.attributes,
        base = pos.length / 3,
        tint = o.userData.tint
      o.updateMatrix()
      normalMatrix.getNormalMatrix(o.matrix)
      for (let j = 0; j < position.count; j++) {
        v.fromBufferAttribute(position, j).applyMatrix4(o.matrix)
        pos.push(v.x, v.y, v.z)
        v.fromBufferAttribute(normal, j).applyNormalMatrix(normalMatrix)
        norm.push(v.x, v.y, v.z)
        const tone = material === paint ? 0.87 + 0.13 * v.y : 1
        color.push(tint.r * tone, tint.g * tone, tint.b * tone)
      }
      if (g.index) for (const i of g.index.array) index.push(base + i)
      else for (let i = 0; i < position.count; i++) index.push(base + i)
      group.remove(o)
    }
    if (!pos.length) continue
    const geo = new T.BufferGeometry()
    for (const [key, data] of Object.entries({ position: pos, normal: norm, color }))
      geo.setAttribute(key, new T.Float32BufferAttribute(data, 3))
    geo.setIndex(index)
    geo.computeBoundingSphere()
    group.add(new T.Mesh(geo, material))
  }
  return group
}
