import * as T from './three.module.js'
import { node, oval, hoop, sweep, bake } from './sculpt.js'
const { PI, sin, cos, abs, pow, sqrt } = Math
const dark = 0x101423,
  gold = 0xdb9f50,
  carbon = 0x20283b
const material = new T.MeshStandardMaterial({ roughness: 0.56, side: T.DoubleSide, vertexColors: true })
material.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 fiber; varying vec3 strand; attribute vec3 flow;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfiber=uv;strand=normalMatrix*flow;',
    )
  shader.fragmentShader =
    'varying vec2 fiber; varying vec3 strand;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   float x=fiber.x+sin(13.*fiber.y)*.004;
   float stripe=sin(302.*x)+sin(188.*x+3.*fiber.y)+sin(69.*x);
   float fade=1.-smoothstep(.005,.04,fwidth(x));
   float along=dot(normalize(strand),normalize(normalize(vViewPosition)+vec3(.28,.69,.59)));
   float shine=pow(max(0.,1.-along*along),22.);
   float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight*=.81+.087*stripe*fade;
   outgoingLight+=vec3(.93,.79,.75)*(.05+.012*stripe*fade)*shine+.048*rim;
   #include <opaque_fragment>`,
    )
}
// Elliptical tapered locks follow parallel-transport frames. Root vertices are fixed.
// Three relative shapes describe lateral swing, drag, and a delayed traveling wave.
function groom(h, scalp) {
  const positions = [],
    colors = [],
    uv = [],
    index = [],
    flow = [],
    swing = [],
    drag = [],
    ripple = []
  const rootColor = new T.Color([0x281919, 0x170f1b, 0x22171a, 0x615a80, 0x331f16, 0x1d101e][h])
  const tips = new T.Color([0x60372b, 0x533032, 0x321e20, 0xe9edff, 0x9b6029, 0xb72a48][h])
  let seed = 7825 + h
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function lock(path, radius, dye = 1, motion = 1, round = 0.62) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const rows = (path.length - 1) * (radius > 0.006 ? 6 : 4),
      n = radius < 0.005 ? 4 : 7,
      start = positions.length / 3
    const frame = curve.computeFrenetFrames(rows, false),
      points = curve.getSpacedPoints(rows)
    const offset = rand() * 2 * PI
    for (let i = 0; i <= rows; i++) {
      const t = i / rows,
        p = points[i],
        size =
          radius *
          (0.015 + 0.985 * pow(1 - t, 0.61)) *
          (0.75 + 0.47 * sin(t * PI)) *
          Math.min(1, 0.1 + t * 12)
      const bend = motion * t * t
      const tone = rootColor.clone().lerp(tips, Math.min(1, dye * (0.22 + 0.85 * sin(t * 1.9))))
      for (let j = 0; j <= n; j++) {
        const a = (j * 2 * PI) / n
        const v = p
          .clone()
          .addScaledVector(frame.normals[i], size * cos(a))
          .addScaledVector(frame.binormals[i], round * size * sin(a))
        positions.push(v.x, v.y, v.z)
        flow.push(...frame.tangents[i].toArray())
        const k = 0.88 + 0.14 * sin(offset * 27) + 0.09 * cos(a + offset)
        colors.push(tone.r * k, tone.g * k, tone.b * k)
        uv.push(j / n + offset, t)
        swing.push(bend * 0.087, bend * 0.008 * sin(offset), bend * 0.01 * cos(offset))
        drag.push(0.016 * bend * Math.sign(p.x), 0.125 * bend, 0.205 * bend)
        ripple.push(
          0.022 * bend * sin(offset + t * 4),
          0.016 * bend * cos(offset),
          0.027 * bend * sin(offset * 0.5 + t * 4),
        )
        if (i < rows && j < n) {
          const v = start + i * (n + 1) + j
          index.push(v, v + 1, v + n + 1, v + n + 1, v + 1, v + n + 2)
        }
      }
    }
  }
  // Crown and temple growth follows the skull from the hairline to the nape.
  for (let j = 0; j < (h === 2 ? 0 : 48); j++) {
    const x = (j / 47 - 0.5) * 0.18,
      f = Math.min(1, abs(x) / 0.09),
      arch = sqrt(1 - f * f)
    const ridge = h === 4 ? 0.039 : h === 2 ? 0 : 0.009
    const r = h === 2 ? 0.0035 : 0.012
    lock(
      [
        [x * 0.74, 0.146 - 0.033 * f, -0.047 + 0.037 * f],
        [x, 0.115 + (0.078 + ridge) * arch, -0.048],
        [x * 1.018, 0.096 + (0.108 + ridge * 0.72) * arch, 0.019],
        [x, 0.064 + 0.105 * arch, 0.088 * arch + 0.018],
        [x * 0.81, 0.034 + 0.021 * arch, 0.113 * arch + 0.028],
        [x * 0.69, h === 2 ? 0.018 : -0.023, 0.09 * arch + 0.016],
      ],
      r,
      0.38 + rand() * 0.28,
      0.035,
    )
  }
  if (h === 1) {
    // A gathered, coiled high puff with tight curls around its silhouette.
    for (let j = 0; j < 118; j++) {
      const a = j * 2.4,
        r = 0.109 * sqrt(rand()),
        y = 0.23 + rand() * 0.037 - 0.43 * r
      const path = [
        [0, 0.156, 0.107],
        [0.57 * r * cos(a), 0.191, 0.119 + 0.58 * r * sin(a)],
      ]
      for (let k = 0; k < 8; k++)
        path.push([
          r * cos(a) + 0.012 * sin(k * 1.74 + a),
          y + 0.03 * cos(k * 0.65) + 0.01 * sin(k * 2.36),
          0.131 + r * sin(a) + 0.014 * cos(k * 1.74 + a),
        ])
      lock(path, 0.007 + rand() * 0.011, rand() * 0.84, 0.17, 0.85)
    }
  }
  if (h === 5) {
    for (let j = 0; j < 43; j++) {
      const a = j * 2.4,
        u = 0.043 * cos(a),
        v = 0.04 * sin(a)
      lock(
        [
          [0, 0.14, 0.066],
          [u * 0.34, 0.177, 0.118],
          [u, 0.19 + v, 0.174],
          [u * 0.94, 0.088 + v, 0.224],
          [u - 0.021, -0.022, 0.236 + v],
          [u + 0.028, -0.173 + rand() * 0.06, 0.201 + v],
          [u + 0.023, -0.238 + rand() * 0.066, 0.265 + v],
        ],
        0.013,
        0.42 + 0.56 * rand(),
        1.05,
      )
    }
  }
  if (h !== 2)
    for (const s of [-1, 1]) {
      const long = h === 3,
        fringe = h === 5 || h === 3,
        count = long ? 38 : 18
      for (let j = 0; j < count; j++) {
        const f = j / count,
          side = s * (0.086 + 0.022 * rand()),
          part = h === 3 ? -0.027 : h === 5 ? 0.018 : 0
        const wave = rand() * 6.28
        const length = long ? 0.28 + rand() * 0.115 : fringe ? 0.14 + 0.057 * rand() : h === 0 ? 0.085 : 0.064
        const front = 0.17 * f - 0.079
        const puff = (h === 3 ? 0.025 : 0.002) * sin(PI * f)
        const path = [
          [part, 0.159 + 0.024 * f, -0.054 + 0.126 * f],
          [part * 0.58 + s * 0.043, 0.182 + 0.016 * sin(PI * f) + puff, front - 0.01],
          [side * 0.92, 0.15 + puff, front - 0.002],
          [side, 0.103, front + 0.019],
        ]
        if (long) {
          path.push(
            [side * 1.04, 0.033, front + 0.046],
            [side * 1.13, -0.035, 0.042 + front + 0.025 * sin(wave)],
            [side * 1.31, -0.105, front + 0.12 + 0.022 * cos(wave)],
            [side * 1.21, -0.158, front + 0.174],
            [side * (1.45 + 0.18 * cos(wave)), 0.09 - length, front + 0.208],
          )
        } else
          path.push([side * 0.95, 0.071, 0.008 + 0.089 * f], [side * 0.87, 0.061 - length, 0.023 + 0.098 * f])
        lock(path, (long ? 0.011 : 0.008) + 0.007 * rand(), 0.46 + rand() * 0.63, long ? 0.88 : 0.051)
        if (j % 2 === 0)
          lock(
            path.map(([x, y, z]) => [x + s * 0.009, y + 0.003, z - 0.009]),
            0.0022,
            0.87,
            long ? 1 : 0.07,
          )
      }
      if (long || h === 5 || h === 1) {
        for (let j = 0; j < 10; j++) {
          const f = j / 10,
            side = s * (0.073 + 0.012 * f)
          lock(
            [
              [s * 0.02, 0.155, -0.054],
              [s * 0.062, 0.169, -0.074],
              [side, 0.111, -0.059],
              [side * 0.98, 0.054, -0.042],
              [side * 1.16, 0.007, -0.06],
              [side * 0.95, -0.033 - f * 0.047, -0.051 - f * 0.04],
            ],
            j % 3 ? 0.002 : 0.005,
            0.89,
            0.22,
          )
        }
      }
    }
  if (h === 2) {
    // Short coils grow from the actual head surface and taper into a temple fade.
    for (let j = 0; j < 720; j++) {
      const a = j * 2.39996
      const f = rand(),
        fr = Math.max(0, cos(a))
      const line = 0.048 + 0.097 * fr ** 2 + 0.046 * sin(a) ** 2
      const y = line + (0.2 - line) * f
      const [x, z] = scalp(a, y)
      const lift = 0.001 + 0.007 * Math.min(1, f * 4)
      const v = new T.Vector3(x, y - 0.083, z - 0.009).normalize()
      const sample = (d, u) => [x + v.x * d + cos(a) * u, y + v.y * d, z + v.z * d + sin(a) * u]
      lock(
        [
          sample(-0.003, -0.003),
          sample(lift * 0.89, -0.003),
          sample(lift, 0.002),
          sample(lift * 0.37, 0.004),
        ],
        0.003 + 0.43 * lift,
        0.07 + 0.35 * rand(),
        0,
        0.88,
      )
    }
  }
  if (h === 3 || h === 4 || h === 5) {
    for (let j = 0; j < 29; j++) {
      const side = h === 5 ? 1 : -1,
        f = j / 29,
        o = (rand() - 0.5) * 0.006
      const end = h === 3 ? 0.019 : 0.05
      lock(
        [
          [side * 0.037, 0.14, -0.058],
          [side * 0.016, 0.156 + f * 0.018, -0.082],
          [side * 0.028, 0.122 + f * 0.056, -0.099 + o],
          [side * 0.074, 0.107 + f * 0.047, -0.068 + o],
          [side * 0.087, 0.062 + f * 0.04, -0.048],
          [side * (0.082 + 0.017 * f), end + f * 0.028, -0.046],
        ],
        0.004 + rand() * 0.005,
        0.74 + 0.3 * rand(),
        0.034,
      )
    }
    for (let j = 0; j < 22; j++) {
      const f = j / 22,
        s = h === 5 ? -1 : 1
      lock(
        [
          [s * -0.035, 0.155, -0.066],
          [s * (-0.007 + f * 0.015), 0.171 + 0.035 * f, -0.086],
          [s * 0.036, 0.116 + 0.085 * f, -0.101 + 0.031 * f],
          [s * 0.075, 0.088 + 0.087 * f, -0.074],
          [s * 0.1, 0.08 + 0.057 * f, -0.017],
          [s * 0.095, 0.024 + 0.062 * f, 0.006],
        ],
        0.005 + 0.004 * rand(),
        0.58 + 0.47 * rand(),
        0.08,
      )
    }
  }
  // A fitted underlayer closes the hairline between swept locks.
  if (h === 3 || h === 4 || h === 5) {
    const s = h === 5 ? -1 : 1
    for (let i = 0; i < 44; i++) {
      const u = i / 44,
        a = rand() * 0.003
      const part = s * (-0.018 + 0.016 * u)
      lock(
        [
          [part, 0.118 + 0.02 * u, -0.078],
          [part, 0.132 + 0.033 * u, -0.099 - a],
          [s * 0.01, 0.138 + 0.043 * u, -0.106 - a],
          [s * 0.053, 0.125 + 0.058 * u, -0.095 + 0.018 * u],
          [s * 0.079, 0.093 + 0.059 * u, -0.068],
          [s * 0.094, 0.061 + 0.064 * u, -0.038],
        ],
        0.002 + rand() * 0.003,
        0.48 + u * 0.53,
        0.04,
      )
    }
    // Fine, loosely swept wisps break the outline of the part and the hairline.
    for (let j = 0; j < 24; j++) {
      const r = rand(),
        side = j % 2 ? s : -s
      lock(
        [
          [side * 0.015, 0.15, -0.071],
          [side * (0.023 + r * 0.019), 0.176 + 0.022 * r, -0.095],
          [side * 0.078, 0.123 + 0.076 * r, -0.077],
          [side * 0.091, 0.088 + 0.042 * r, -0.048],
          [side * 0.092, 0.031 + 0.088 * r, -0.033],
        ],
        0.00067 + rand() * 0.00067,
        0.97,
        0.092,
      )
    }
  }
  const start = positions.length / 3,
    cols = 80,
    rows = 20
  if (h !== 2)
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const a = (i / cols) * 2 * PI,
          f = j / rows,
          fr = Math.max(0, -cos(a))
        const edge =
          0.003 +
          0.133 * fr ** 1.3 +
          0.053 * sin(a) ** 2 +
          (0.005 * cos(a * 11) + 0.002 * cos(a * 23)) * fr ** 4
        const angle = (1 - f) * Math.acos((edge - 0.086) / 0.125)
        const k = sin(angle)
        positions.push(k * sin(a) * 0.097, 0.086 + 0.125 * cos(angle), 0.011 + k * cos(a) * 0.126)
        flow.push(-sin(a) * cos(angle), k, -cos(a) * cos(angle))
        colors.push(...rootColor.clone().lerp(tips, 0.22).toArray())
        uv.push(i / 9, f)
        swing.push(0, 0, 0)
        drag.push(0, 0, 0)
        ripple.push(0, 0, 0)
        if (i < cols && j < rows) {
          const m = start + j * (cols + 1) + i
          index.push(m, m + 1, m + cols + 1, m + cols + 1, m + 1, m + cols + 2)
        }
      }
  const geo = new T.BufferGeometry()
  for (const [n, a] of Object.entries({ position: positions, color: colors, flow, uv }))
    geo.setAttribute(n, new T.Float32BufferAttribute(a, n === 'uv' ? 2 : 3))
  geo.morphAttributes.position = [swing, drag, ripple].map((a) => new T.Float32BufferAttribute(a, 3))
  geo.morphTargetsRelative = true
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'hair'
  return mesh
}
export function hairstyle(h, trim, scalp) {
  const group = new T.Group(),
    details = new T.Group()
  group.add(details, groom(h, scalp))
  if (h === 1) {
    for (const s of [-1, 1]) {
      const lens = node(details, 'lens' + s, s * 0.048, 0.147, -0.088)
      lens.rotation.y = -s * 0.38
      lens.rotation.x = 0.34
      oval(lens, dark, 0, 0, 0, 0.046, 0.04, 0.02)
      hoop(lens, gold, 0, 0, -0.019, 0.036, 0.006)
      oval(lens, 0x16888d, 0, 0, -0.018, 0.033, 0.033, 0.011)
      oval(lens, 0x9cffff, -0.008, 0.008, -0.029, 0.007, 0.009, 0.001, 0, 0, 0, true)
    }
  }
  if (h === 5) {
    for (const s of [-1, 1])
      sweep(
        details,
        gold,
        [
          [s * 0.075, 0.133, -0.048],
          [s * 0.086, 0.163, -0.041],
          [s * 0.092, 0.206, -0.038],
          [s * 0.089, 0.24, -0.003],
        ],
        0.016,
        0.0006,
      )
  }
  if (h === 4) {
    for (const s of [-1, 1]) {
      oval(details, carbon, 0.092 * s, 0.049, 0.002, 0.022, 0.05, 0.05)
      oval(details, 0xffb321, 0.109 * s, 0.049, 0.002, 0.012, 0.043, 0.043)
      hoop(details, trim, 0.12 * s, 0.049, 0.002, 0.025, 0.003, 0, PI / 2, 0, true)
      sweep(
        details,
        0xf0a228,
        [
          [s * 0.102, 0.055, 0],
          [s * 0.108, 0.132, 0.017],
          [s * 0.072, 0.207, 0.035],
          [0, 0.227, 0.042],
        ],
        0.014,
      )
    }
  }
  bake(details)
  return group
}
