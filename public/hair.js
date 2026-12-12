import * as T from './three.module.js'
import { node, oval, hoop, sweep, bake } from './sculpt.js'
const { PI, sin, cos, abs, pow, sqrt } = Math
const dark = 0x101423,
  gold = 0xdb9f50,
  carbon = 0x20283b
// Seed a sheet of fine fibers. Each grows along its own curl and terminates
// independently. Mipmaps keep the silhouette stable beyond portrait range.
function strandMap() {
  const w = 384,
    h = 512,
    pixels = new Uint8Array(w * h * 4)
  let state = 9709
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 238; i++) {
    const x0 = (random() + random() - 1) * 0.424,
      phi = random() * 6.28
    const loose = i < 43
    const curl = (loose ? 0.058 : 0.008) * (0.2 + random()),
      drift = (random() - 0.5) * (loose ? 0.27 : 0.06)
    const tip = 1 - 0.39 * random() ** 2
    const width = (loose ? 0.52 : 1.04) + random() * 0.72
    const shade = 46 + 200 * random()
    for (let y = 0; y < tip * h; y++) {
      const t = y / h
      const x = w * (0.5 + x0 + drift * t + curl * sin(8 * t + phi) + 0.008 * cos(t * 17 + phi))
      for (let j = Math.max(0, Math.floor(x - 2)); j <= Math.min(w - 1, x + 2); j++) {
        const k = (y * w + j) * 4
        const a = Math.max(0, 1 - Math.abs(j - x) / width) * Math.min(1, (tip - t) * 20)
        pixels[k] = pixels[k] * (1 - a) + shade * a
        pixels[k + 1] = pixels[k + 1] * (1 - a) + a * (126 + 116 * cos(phi))
        pixels[k + 2] = pixels[k + 2] * (1 - a) + a * (130 + 110 * sin(16 * t + phi))
        pixels[k + 3] = pixels[k + 3] * (1 - a) + a * 255
      }
    }
  }
  const tex = new T.DataTexture(pixels, w, h)
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  tex.anisotropy = 4
  return tex
}
const fibers = strandMap()
const material = new T.MeshStandardMaterial({
  roughness: 0.93,
  side: T.DoubleSide,
  vertexColors: true,
  alphaToCoverage: true,
})
material.onBeforeCompile = (shader) => {
  shader.uniforms.fibers = { value: fibers }
  shader.vertexShader =
    'varying vec2 fiber; varying vec3 strand; attribute vec3 flow;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfiber=uv;strand=normalMatrix*flow;',
    )
  shader.fragmentShader =
    'uniform sampler2D fibers; varying vec2 fiber; varying vec3 strand;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec4 strands=texture2D(fibers,fiber);
   float cut=fiber.x<0.?1.:strands.a;
   if(cut<.21)discard;
   diffuseColor.a=smoothstep(.22,.71,cut);
   float variation=strands.r/max(.18,strands.a);
   diffuseColor.rgb*=fiber.x<0.?.76:.39+variation*1.02;
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
   vec3 t=normalize(strand);
   vec3 view=normalize(vViewPosition);
   vec3 halfLight=normalize(view+vec3(.58,.77,.38));
   float theta=dot(t,halfLight)+.148*(strands.g-.5)+.034*sin(fiber.x*122.);
   float primary=exp(-64.*(theta-.095)*(theta-.095));
   float secondary=exp(-18.*(theta+.19)*(theta+.19));
   float back=pow(1.-abs(dot(t,normalize(view+vec3(-.61,.48,-.7)))),5.);
   vec3 pigment=diffuseColor.rgb;
   float occlusion=smoothstep(0.,.24,fiber.y);
   float roots=smoothstep(.015,.48,fiber.y);
   outgoingLight=mix(outgoingLight,pigment*.41,.29)*(.67+.37*roots);
   outgoingLight*=.93+.095*strands.g;
   outgoingLight+=(.14*primary*vec3(1.,.9,.78)+.19*secondary*sqrt(pigment)+.13*back*vec3(1.,.64,.37))*(.32+strands.b)*occlusion;
   #include <opaque_fragment>`,
      )
}
function groom(h, scalp) {
  const positions = [],
    colors = [],
    uv = [],
    index = [],
    flow = [],
    swing = [],
    drag = [],
    ripple = []
  const rootColor = new T.Color([0x281919, 0x170f1b, 0x22171a, 0x655766, 0x331f16, 0x1d101e][h])
  const tips = new T.Color([0x60372b, 0x533032, 0x321e20, 0xfff3ea, 0x9b6029, 0xb72a48][h])
  let seed = 7825 + h
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function lock(path, radius, dye = 1, motion = 1, round = 0.62) {
    const controls = path.map(([x, y, z]) => new T.Vector3(x, y, z))
    // Round the guide bends before sampling the surface. Keep tight coils
    // intact and preserve the planted root and end of each strand.
    let guide = controls
    if (h !== 2 && path.length > 4) {
      guide = [controls[0]]
      for (let j = 1; j < controls.length; j++) {
        const start = controls[j - 1],
          end = controls[j]
        guide.push(start.clone().lerp(end, 0.23), start.clone().lerp(end, 0.77))
      }
      guide.push(controls.at(-1))
      // Corner cutting gives long locks a continuous arc at the crown.
      for (let pass = 0; pass < 2; pass++) {
        const prev = guide
        guide = prev.map((v, i) =>
          !i || i === prev.length - 1
            ? v
            : v
                .clone()
                .multiplyScalar(0.42)
                .addScaledVector(prev[i - 1], 0.29)
                .addScaledVector(prev[i + 1], 0.29),
        )
      }
    }
    const curve = new T.CatmullRomCurve3(guide)
    const rows = (path.length - 1) * (h === 2 ? 3 : radius > 0.006 ? 7 : 4)
    const frame = curve.computeFrenetFrames(rows, false),
      points = curve.getSpacedPoints(rows)
    const offset = rand() * 2 * PI
    // Two concave sheets cross each guide. Tangents carry the highlights
    // across the whole lock instead of lighting each side as a solid tube.
    const fine = radius < 0.0035
    const sheets = fine ? 1 : 2
    for (let sheet = 0; sheet < sheets; sheet++) {
      const start = positions.length / 3,
        segments = fine ? 1 : 2
      const a = offset + sheet * PI * 0.5
      const phase = rand() * 6.28
      for (let i = 0; i <= rows; i++) {
        const t = i / rows,
          p = points[i]
        const size =
          radius * (fine ? 1.46 : 2.46) * (0.38 + 0.62 * pow(1 - t, 0.48)) * (0.64 + 0.52 * sin(t * PI))
        const bend = motion * t * t * (0.91 + 0.16 * sin(phase))
        const tone = rootColor
          .clone()
          .lerp(tips, Math.min(1, dye * (0.055 + 0.9 * sin(t * 1.76))))
          .multiplyScalar(0.89 + 0.18 * sin(offset * 31))
        const angle = a + 0.23 * sin(phase + 5 * t)
        for (let j = 0; j <= segments; j++) {
          const f = j / segments,
            across = (2 * f - 1) * size
          const depth = size * ((1 - (2 * f - 1) ** 2) * 0.31 + 0.118 * sin(phase + 7 * t))
          const v = p
            .clone()
            .addScaledVector(frame.normals[i], across * cos(angle) - depth * sin(angle))
            .addScaledVector(
              frame.binormals[i],
              (across * sin(angle) + depth * cos(angle)) * (0.65 + 0.35 * round),
            )
          positions.push(v.x, v.y, v.z)
          flow.push(...frame.tangents[i].toArray())
          const k = (0.69 + 0.32 * sin(offset * 29) + 0.11 * cos(phase)) * (0.53 + 0.47 * Math.min(1, t * 5))
          colors.push(tone.r * k, tone.g * k, tone.b * k)
          uv.push(sheet ? 1 - f : f, t)
          swing.push(bend * 0.082, bend * 0.008 * sin(offset), bend * 0.012 * cos(offset))
          drag.push(0.014 * bend * Math.sign(p.x), 0.117 * bend, 0.186 * bend)
          ripple.push(
            0.027 * bend * sin(phase + t * 5),
            0.017 * bend * cos(offset),
            0.032 * bend * sin(offset * 0.5 + t * 5),
          )
          if (i < rows && j < segments) {
            const q = start + i * (segments + 1) + j
            index.push(q, q + 1, q + segments + 1, q + segments + 1, q + 1, q + segments + 2)
          }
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
          side = s * (0.086 + 0.024 * rand()),
          part = h === 3 ? -0.027 : h === 5 ? 0.018 : 0
        const wave = rand() * 6.28
        const length = long ? 0.28 + rand() * 0.115 : fringe ? 0.14 + 0.057 * rand() : h === 0 ? 0.085 : 0.064
        const front = 0.17 * f - 0.062
        const puff = (h === 3 ? 0.025 : 0.002) * sin(PI * f)
        const path = [
          [part, 0.159 + 0.024 * f, -0.054 + 0.126 * f],
          [part * 0.58 + s * 0.043, 0.183 + 0.03 * sin(PI * f) + puff, front - 0.01],
          [side * 0.85, 0.158 + puff, front - 0.002],
          [side, 0.103, front + 0.019],
        ]
        if (long) {
          path.push(
            [side * (1.02 + 0.135 * sin(wave)), 0.033, front + 0.043 + 0.016 * cos(wave)],
            [side * (1.16 + 0.156 * cos(wave)), -0.035, 0.042 + front + 0.025 * sin(wave)],
            [side * 1.31, -0.105, front + 0.12 + 0.022 * cos(wave)],
            [side * 1.21, -0.158, front + 0.174],
            [side * (1.45 + 0.18 * cos(wave)), 0.062 - length + 0.038 * sin(wave), front + 0.208],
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
    // A sweeping part, rooted inside the forehead with staggered fine hair
    // at the temples. The left and right sides have different growth lengths.
    const part = h === 5 ? 0.031 : h === 3 ? -0.026 : -0.035
    for (const s of [-1, 1]) {
      const heavy = s * part < 0
      for (let j = 0; j < 23; j++) {
        const u = rand()
        lock(
          [
            [part * 0.58, 0.119 + 0.012 * u, -0.078],
            [part * 0.6 + s * 0.012, 0.144 + 0.014 * u, -0.101],
            [part * 0.6 + s * 0.05, 0.15 + 0.034 * u, -0.092],
            [s * 0.084, 0.116 + 0.048 * u, -0.062],
            [s * 0.093, 0.044 + 0.07 * u, -0.02],
          ],
          0.0028 + rand() * 0.003,
          0.43 + 0.32 * u,
          0.12,
        )
      }
      for (let j = 0; j < 64; j++) {
        const u = j / 64,
          loose = j % 6 === 0
        const z = rand() * 0.006
        const f = rand() * 0.014
        const crest = (heavy ? 0.029 : 0.014) * sin(PI * u) + 0.008 * rand()
        const end =
          h === 3 ? -0.104 + rand() * 0.139 : h === 5 ? -0.044 + rand() * 0.118 : 0.052 + 0.028 * rand()
        const path = [
          [part + s * (rand() - 0.5) * 0.011, 0.113 + 0.058 * u, -0.066 + 0.064 * u],
          [part + s * 0.004, 0.144 + 0.05 * u, -0.097 + 0.059 * u + z],
          [part + s * (heavy ? 0.042 : 0.017), 0.153 + 0.046 * u + crest, -0.099 + 0.033 * u + z],
          [s * (heavy ? 0.058 : 0.062), 0.112 + 0.053 * u + crest + f, -0.094 + 0.04 * u + z],
          [s * (0.087 + 0.009 * u), 0.089 + 0.041 * u, -0.052 + 0.057 * u],
          [s * (0.089 + f), 0.064 + 0.02 * u, -0.024 + 0.067 * u],
          [s * (0.092 + 0.01 * cos(u * 9)), end + 0.026, -0.017 + 0.117 * u],
          [s * (0.086 + f), end, 0.001 + 0.116 * u],
        ]
        if (loose) {
          path[2][1] += 0.014
          path[3][1] -= 0.009
          path[3][2] -= 0.008
        }
        lock(path, loose ? 0.0013 : 0.005 + rand() * 0.006, 0.64 + rand() * 0.51, h === 3 ? 0.29 : 0.085)
      }
      for (let j = 0; j < 33; j++) {
        const t = rand()
        lock(
          [
            [part, 0.139, -0.082],
            [part + s * 0.025, 0.166 + 0.046 * t, -0.098],
            [s * 0.058, 0.13 + 0.045 * t, -0.1],
            [s * 0.082, 0.1 + 0.016 * t, -0.073],
            [s * (0.078 + 0.025 * t), 0.045, -0.046],
            [s * (0.088 + 0.019 * t), 0.008 - 0.068 * t, -0.042 - 0.024 * t],
          ],
          0.00066 + rand() * 0.0012,
          0.91,
          0.21,
        )
      }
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
          0.155 * fr ** 1.3 +
          0.053 * sin(a) ** 2 +
          (0.002 * cos(a * 11) + 0.001 * cos(a * 23)) * fr ** 4
        const angle = (1 - f) * Math.acos((edge - 0.086) / 0.125)
        const k = sin(angle)
        positions.push(k * sin(a) * 0.097, 0.086 + 0.125 * cos(angle), 0.011 + k * cos(a) * 0.126)
        flow.push(-sin(a) * cos(angle), k, -cos(a) * cos(angle))
        colors.push(...rootColor.clone().lerp(tips, 0.22).toArray())
        uv.push(-1, f)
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
