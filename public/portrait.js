import { shadows } from './occlusion.js'

// Integrate Blender's hemisphere samples across neighboring skin vertices.
// The warm channel carries further through thin skin along a contact edge.
function indirect(h, u, v, tone) {
  const x = (u - 0.25) * 128,
    y = v * 94
  if (x <= 0 || x >= 64) return
  const col = Math.floor(x),
    row = Math.min(93, Math.floor(y)),
    k = row * 65 + col
  const read = (i) => '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(shadows[h][i])
  const mix = (i) => read(i) * (1 - (x - col)) + read(i + 1) * (x - col)
  const occlusion = (mix(k) * (1 - (y - row)) + mix(k + 65) * (y - row)) / 60
  const falloff = occlusion * Math.min(1, x / 4, (64 - x) / 4)
  tone.r *= 1 - 0.43 * falloff
  tone.g *= 1 - 0.57 * falloff
  tone.b *= 1 - 0.54 * falloff
}
import { skin } from './dermis.js'
import * as T from './three.module.js'
import { oval, hoop, sweep, gem, bake } from './sculpt.js'
import { hairstyle } from './hair.js'
const { PI, abs, sin, cos, exp, sqrt, pow, max, min } = Math
const smooth = T.MathUtils.smoothstep
const bell = (x, width) => exp(-((x / width) ** 2))
const c = (hex) => new T.Color(hex)
const traits = [
  // complexion, jaw breadth, cheek width, eye spacing, aperture, nose, iris, brow, lip
  [0xc08361, 0.069, 0.087, 0.035, 0.0071, 1.16, 0x9c5f23, 0x241415, 0x90423b],
  [0xa66041, 0.055, 0.083, 0.035, 0.0092, 1.15, 0x326959, 0x21131d, 0x872e37],
  [0x804f37, 0.076, 0.093, 0.036, 0.0078, 1.32, 0x774729, 0x180f15, 0x672c27],
  [0xe9aa8a, 0.055, 0.082, 0.034, 0.009, 0.93, 0x514969, 0x412944, 0x9e424b],
  [0xc68157, 0.061, 0.083, 0.034, 0.0082, 1, 0x417c72, 0x21191f, 0x954e3a],
  [0xe3a17a, 0.058, 0.085, 0.035, 0.0074, 0.9, 0x824622, 0x38151b, 0x9f1e39],
]
// Continuous Hermite interpolation prevents hard horizontal lines in the cheeks.
function sample(rows, y, k) {
  let i = 0
  while (i + 2 < rows.length && rows[i + 1][0] < y) i++
  const a = rows[i],
    b = rows[i + 1],
    l = rows[max(0, i - 1)],
    r = rows[min(rows.length - 1, i + 2)]
  const d = b[0] - a[0],
    u = Math.max(0, Math.min(1, (y - a[0]) / d))
  return (
    a[k] +
    (b[k] - a[k]) * u * u * (3 - 2 * u) +
    u * (1 - u) * d * (((1 - u) * (b[k] - l[k])) / (b[0] - l[0]) - (u * (r[k] - a[k])) / (r[0] - a[0]))
  )
}
const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, side: T.DoubleSide })
// A shared surface builder for skin, eyelids, brows and lips. Closed-eye geometry
// is stored as a second shape so blinking never scales the iris vertically.
function surface(parent, name, cols, rows, material, fn, blink = false) {
  const positions = [],
    colors = [],
    index = [],
    closed = [],
    uv = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows
      const [x, y, z, tone] = fn(u, v, 0)
      positions.push(x, y, z)
      colors.push(tone.r, tone.g, tone.b)
      uv.push(u, v)
      if (blink) closed.push(...fn(u, v, 1).slice(0, 3))
      if (i < cols && j < rows) {
        const a = i + j * (cols + 1),
          b = a + cols + 1
        index.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  const geo = new T.BufferGeometry()
  for (const [key, array, n] of [
    ['position', positions, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(array, n))
  if (blink) geo.morphAttributes.position = [new T.Float32BufferAttribute(closed, 3)]
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.name = name
  parent.add(mesh)
  return mesh
}
// A separate gaze uniform per instance allows two players of the same class
// to look in different directions while sharing the compiled shader.
export function eyePaint(h, look) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.36 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.look = { value: look }
    shader.uniforms.iris = { value: c(traits[h][6]) }
    shader.vertexShader =
      'varying vec2 irisCoord;\n' +
      shader.vertexShader.replace(
        '#include <morphtarget_vertex>',
        '#include <morphtarget_vertex>\nirisCoord=transformed.xy;',
      )
    shader.fragmentShader =
      'uniform vec2 look;uniform vec3 iris;varying vec2 irisCoord;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 p=(irisCoord-vec2(sign(irisCoord.x)*${traits[h][3] - 0.00035},.06805)-look)/.00678;
    float r=length(p),angle=atan(p.y,p.x);
    float fibers=.5*sin(49.*angle+cos(19.*angle)+5.*r)+.27*sin(121.*angle+sin(angle*25.)+7.*r);
    float fade=1.-smoothstep(.035,.21,fwidth(p.x));
    float crown=exp(-45.*abs(.54+.06*fibers-r));
    vec3 color=iris*(.64-.39*p.y+.4*fibers*fade+.24*crown);
    color*=1.-.45*smoothstep(.21,.84,p.y);
    color+=vec3(.11,.075,.036)*smoothstep(.17,.67,-p.y)*fade;
    color+=vec3(.122,.062,.014)*exp(-abs(.49-r)*14.)*(.7+.43*fibers);
    color=mix(color,vec3(.009,.005,.014),smoothstep(.75,1.,r));
    color=mix(vec3(.003,.002,.006),color,smoothstep(.4,.452,r));
    diffuseColor.rgb=mix(color,diffuseColor.rgb,smoothstep(.94,1.03,r));
    vec2 reflectPos=p-vec2(.33,.25);
    float wet=exp(-pow(abs(r-1.12)*5.,2.))*(.5-.5*p.y);
    diffuseColor.rgb+=vec3(.037,.047,.055)*wet;
    diffuseColor.rgb+=vec3(.39,.46,.57)*exp(-abs(p.y-.31+.19*p.x*p.x)*23.)*exp(-p.x*p.x*1.86);
    diffuseColor.rgb+=vec3(.19,.22,.25)*exp(-dot(reflectPos,reflectPos)*6.);
    diffuseColor.rgb+=vec3(2.2,2.4,2.55)*(1.-smoothstep(.08,.175,length(reflectPos*vec2(.81,1.36))));
    diffuseColor.rgb+=.46*(1.-smoothstep(.02,.12,length(p+vec2(.48,.31))));
   `,
      )
  }
  m.customProgramCacheKey = () => 'iris' + h
  return m
}
export function sculptHead(h, slim, trim) {
  const group = new T.Group(),
    details = new T.Group()
  group.add(details)
  const [skinHex, jaw, cheek, space, height, nose, , browHex, lipHex] = traits[h]
  const base = c(skinHex),
    lip = c(lipHex),
    brow = c(browHex),
    shadow = c(0x391421)
  const chin = [-0.056, -0.048, -0.061, -0.05, -0.05, -0.047][h]
  // height, width, front and rear planes
  const profile = [
    [chin, 0.001, -0.079, -0.078],
    [chin + 0.005, slim ? 0.018 : 0.022, -0.09, -0.054],
    [chin + 0.018, jaw * (slim ? 0.724 : 0.693), -0.094, -0.016],
    [-0.016, jaw + 0.001, -0.091, 0.019],
    [0.008, jaw + 0.014, -0.091, 0.056],
    [0.04, cheek - 0.003, -0.09, 0.087],
    [0.058, cheek - 0.001, -0.089, 0.101],
    [0.078, cheek * 0.973, -0.088, 0.111],
    [0.1, cheek * 0.99, -0.092, 0.116],
    [0.132, cheek * 0.987, -0.091, 0.113],
    [0.164, 0.074, -0.071, 0.092],
    [0.187, 0.046, -0.041, 0.064],
    [0.2, 0.001, 0.009, 0.01],
  ]
  const eyeline = 0.067
  const half = slim ? 0.01565 : 0.0155
  function depth(x, y) {
    const a = abs(x),
      width = sample(profile, y, 1),
      lo = sample(profile, y, 2),
      hi = sample(profile, y, 3)
    const t = min(1, a / width),
      weight = sqrt(1 - t * t)
    const bridge =
      nose *
      (0.016 * bell(x - 0.00075, 0.01) * bell(y - 0.052, 0.032) +
        0.016 * bell(x, 0.0105) * bell(y - 0.027, 0.009) +
        0.0116 * bell(a - 0.011 * nose ** 0.45, 0.0058) * bell(y - 0.022, 0.0066) +
        0.0039 * bell(x, 0.0036) * bell(y - 0.017, 0.004))
    const orbit = 0.00635 * bell(a - space, 0.024) * bell(y - 0.07, 0.014)
    const ridge = 0.0048 * bell(a - 0.036, 0.028) * bell(y - 0.088, 0.011)
    const cheekbone = 0.0044 * bell(a - 0.049, 0.02) * bell(y - 0.047, 0.025)
    const fold = 0.0012 * bell(a - 0.017 + 0.39 * (y - 0.018), 0.004) * bell(y - 0.014, 0.017)
    const chinPad = 0.006 * bell(x, 0.02) * bell(y - chin - 0.014, 0.011)
    const muzzle = 0.0085 * bell(x, 0.029) * bell(y, 0.015)
    const groove = 0.0021 * bell(x, 0.0035) * bell(y - 0.011, 0.008)
    const trough = 0.001 * bell(a - 0.029, 0.018) * bell(y - 0.055 + 0.004 * cos(72 * x), 0.004)
    const hollow = 0.0028 * bell(a - 0.054, 0.018) * bell(y - 0.009, 0.024)
    const lower = 0.0029 * bell(x, 0.018) * bell(y + 0.016, 0.005)
    const philtrum = 0.00145 * bell(a - 0.004, 0.0028) * bell(y - 0.009, 0.006)
    const infraorbital =
      (0.0015 + 0.00028 * sin(x * 95)) *
      bell(a - space, 0.015) *
      bell(y - 0.056 + 0.003 * cos(84 * x), 0.0041)
    const browArch = 0.0022 * bell(a - 0.024, 0.021) * bell(y - 0.087, 0.014)
    const nasalPlane = 0.0028 * bell(x, 0.014) * bell(y - 0.046, 0.021)
    const lipCorner = 0.00096 * bell(a - 0.025, 0.004) * bell(y + 0.003, 0.006)
    const wing = 0.0017 * bell(a - 0.017, 0.003) * bell(y - 0.022, 0.006)
    return (
      lo +
      (hi - lo) * 0.5 * (1 - weight ** 0.85) +
      (trough -
        infraorbital -
        browArch -
        nasalPlane +
        lipCorner +
        hollow +
        lower +
        wing -
        philtrum +
        orbit +
        fold +
        groove -
        bridge -
        ridge -
        cheekbone -
        muzzle -
        chinPad) *
        smooth(weight, 0.13, 0.52)
    )
  }
  surface(group, 'complexion', 256, 188, skin, (u, v) => {
    const y = chin + (0.2 - chin) * v,
      angle = (u - 0.5) * 2 * PI,
      x = sample(profile, y, 1) * sin(angle),
      a = abs(x)
    const lo = sample(profile, y, 2),
      hi = sample(profile, y, 3),
      front = cos(angle) > 0
    const z = front ? depth(x, y) : lo + (hi - lo) * 0.5 * (1 - cos(angle))
    const tone = base.clone()
    if (front) {
      const under = bell(a - space, 0.022) * bell(y - 0.061, 0.008)
      const socket = bell(a - space, 0.025) * bell(y - 0.076, 0.011)
      const cheekTint = bell(a - 0.049, 0.024) * bell(y - 0.039, 0.016)
      const temple = bell(a - 0.062, 0.016) * bell(y - 0.078, 0.037)
      const smile = bell(a - 0.02 + 0.36 * (y - 0.014), 0.0056) * bell(y - 0.012, 0.017)
      const alar = bell(a - 0.016, 0.005) * bell(y - 0.021, 0.006)
      tone.lerp(shadow, 0.17 * temple + 0.083 * smile + 0.23 * alar)
      tone.lerp(lip, 0.265 * cheekTint + 0.14 * bell(x, 0.017) * bell(y - 0.024, 0.009))
      tone.lerp(
        shadow,
        0.178 * under + (slim ? 0.297 : 0.18) * socket + 0.36 * bell(x, 0.014) * bell(y - 0.016, 0.004),
      )
      if (h === 0 || h === 2) {
        const beard =
          1 - smooth(y + 0.051 - 0.101 * (a / 0.082) ** 2.7 - 0.014 * bell(x, 0.018), 0.001, 0.028)
        const moustache =
          bell(y - 0.009 + 0.005 * smooth(a, 0.009, 0.024), 0.0035) * (1 - smooth(a, 0.014, 0.026))
        tone.lerp(
          brow,
          Math.max(0.89 * beard, 0.79 * (1 - smooth(y, chin + 0.01, chin + 0.036)), moustache * 0.69) *
            (h === 0 ? 1 : 0.81),
        )
      }
      tone.lerp(
        shadow,
        0.23 * bell(x, 0.018) * bell(y + 0.013, 0.004) +
          0.15 * bell(a - 0.022, 0.004) * bell(y + 0.003, 0.004),
      )
      indirect(h, u, v, tone)
      tone.multiplyScalar(1 - 0.14 * smooth(y, 0.106, 0.155) - 0.07 * smooth(a, 0.058, 0.085))
    }
    if (h === 2) {
      const hairline = 0.146 - 0.072 * (a / 0.094) ** 2 + 0.003 * cos(190 * x)
      tone.lerp(brow, smooth(y, front ? hairline : 0.05, front ? hairline + 0.009 : 0.069))
    }
    if (front && h === 4 && y < 0.063 && y > 0.025)
      tone.lerp(brow, 0.21 * bell(y - 0.047, 0.011) * pow(abs(sin(453 * x + 19 * sin(y * 1800))), 15))
    return [x, y, z, tone]
  })
  // Short tapered hairs fitted to the curved skin rather than a flat decal.
  let seed = 701 + h
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function follicles(parent, count, place) {
    const points = [],
      tones = []
    for (let j = 0; j < count; j++) {
      const [x, y, dx, dy, r, d, tone] = place()
      for (const [u, v] of [
        [0, -1],
        [0, 1],
        [1, 0],
      ]) {
        const xx = x + dx * u + r * v,
          yy = y + dy * u
        points.push(xx, yy, depth(xx, yy) - d - u * 0.00019)
        tones.push(tone.r, tone.g, tone.b)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
    geo.computeVertexNormals()
    parent.add(new T.Mesh(geo, matte))
  }
  if (h === 0 || h === 2) {
    follicles(group, h === 0 ? 5400 : 2900, () => {
      const s = rnd() > 0.5 ? 1 : -1,
        u = rnd(),
        x = s * 0.072 * u
      const start = chin + 0.006 + 0.049 * u ** 3
      let y = start + (0.021 + 0.038 * u ** 3) * rnd()
      const upper = rnd() < 0.105
      if (upper) y = 0.007 - 0.005 * u + 0.0045 * rnd() - 0.0009 * bell(u, 0.21)
      const xx = upper ? x * 0.344 : x
      const xxSafe = s * Math.min(abs(xx), 0.965 * sample(profile, y, 1))
      return [
        xxSafe,
        y,
        s * (rnd() - 0.65) * 0.0025,
        -0.001 - rnd() * 0.002,
        0.00017 + rnd() * 0.00025,
        0.00057,
        brow.clone().lerp(base, 0.16 + 0.42 * rnd()),
      ]
    })
  }
  const openLash = [],
    closedLash = []
  const mouth = [0.026, 0.025, 0.028, 0.025, 0.025, 0.024][h]
  const seamAt = (x, t) =>
    -0.0018 +
    [0.0004, 0.003, -0.002, 0.001, 0.004, -0.0004][h] * t * t -
    0.0009 * bell(x, 0.005) +
    (0.0011 * x) / mouth
  surface(
    group,
    'mouth',
    48,
    8,
    matte,
    (u, v, f) => {
      const x = (u * 2 - 1) * mouth,
        t = abs(x) / mouth
      const y = seamAt(x, t) - 0.0047 * f * (1 - v) * (1 - t * t)
      return [x, y, depth(x, y) - 0.001 * (1 - t * t) - 0.0002, shadow.clone().multiplyScalar(0.41 + 0.3 * v)]
    },
    true,
  )
  for (const sign of [-1, 1]) {
    surface(
      group,
      'lip' + sign,
      50,
      10,
      matte,
      (u, v, f) => {
        const x = (u * 2 - 1) * mouth,
          t = abs(x) / mouth
        const seam = seamAt(x, t) - (sign < 0 ? 0.0047 * f * (1 - t * t) : 0)
        const width =
          (sign > 0 ? 0.0057 + 0.0021 * bell(abs(x) - 0.006, 0.004) : 0.0083) *
          (h === 1 || h === 2 ? 1.23 : 1)
        const y = seam + sign * width * v * (1 - t * t)
        const tone = lip
          .clone()
          .lerp(base, h === 0 || h === 2 ? 0.46 : 0.08)
          .lerp(shadow, 0.83 * (1 - smooth(v, 0, 0.31)))
          .lerp(base, 0.96 * smooth(v, 0.46, 1))
        tone.multiplyScalar(0.985 + 0.061 * sin(x * 2340 + v * 2.8) + 0.036 * sin(x * 4800 - v))
        if (sign < 0) tone.multiplyScalar(1.21 + 0.46 * bell(x, 0.009) * bell(v - 0.54, 0.19))
        tone.multiplyScalar(1 + 0.067 * sin(u * 121 + v * 3))
        return [x, y, depth(x, y) - 0.0004 - (0.0021 * (1 - v) + 0.0037 * sin(PI * v)) * (1 - t * t), tone]
      },
      true,
    )
  }
  for (const s of [-1, 1]) {
    const ear = cheek * s
    oval(details, skinHex, ear, 0.043, 0.004, 0.013, 0.027, 0.015)
    oval(details, lipHex, ear * 1.08, 0.044, -0.006, 0.006, 0.017, 0.006)
    sweep(
      details,
      skinHex,
      [
        [s * (cheek + 0.007), 0.026, -0.006],
        [s * (cheek + 0.013), 0.046, -0.009],
        [s * (cheek + 0.011), 0.063, -0.005],
        [s * (cheek + 0.004), 0.067, -0.002],
        [s * cheek, 0.061, 0],
      ],
      0.003,
      0.002,
    )
    if (slim) {
      hoop(details, 0xd59747, ear, 0.011, -0.007, 0.009, 0.0015, 0, 0.6 * s)
      gem(details, trim, ear, -0.006, -0.007, 0.0036, 0.011, 0.0036)
    }
    // Match the edges of the eyelids to the same curved opening as the sclera.
    const eye = (u, v, f) => {
      const t = u * 2 - 1,
        x = s * (space + half * t),
        round = max(0, 1 - t * t) ** 0.76 * (1 - 0.094 * t)
      const line = eyeline + [0.00045, 0.0018, -0.0006, 0.0015, 0.0012, 0.00235][h] * t - 0.0008 * t * t
      const y = line + 1.035 * height * round * ((v - 0.4) * (1 - f) - 0.185 * f)
      const offset = (0.00038 + 0.0039 * round * (0.66 + 0.34 * sin(v * PI))) * (1 - 0.63 * f)
      return [x, y, offset]
    }
    surface(
      group,
      'sclera' + s,
      32,
      14,
      matte,
      (u, v, f) => {
        const [x, y, d] = eye(u, v, f)
        return [
          x,
          y,
          depth(x, y) - d,
          c(0xf7e9dc)
            .lerp(lip, 0.56 * bell(u, 0.11))
            .multiplyScalar(0.81 - 0.54 * v ** 3 - 0.31 * (u * 2 - 1) ** 4),
        ]
      },
      true,
    )
    for (const side of [-1, 1]) {
      surface(
        group,
        'lid' + s + ':' + side,
        42,
        14,
        skin,
        (u, v, f) => {
          const [x, line, d] = eye(u, side === 1 ? 1 : 0, f)
          const feather = 1 - (2 * u - 1) ** 4
          const y = line + side * (side === 1 ? 0.011 + 0.004 * f : 0.008) * v * (0.32 + 0.68 * feather)
          const tint = base.clone()
          const liner = side === 1 ? 1 - smooth(v, 0.07, slim ? 0.26 : 0.18) : 0.43 * (1 - smooth(v, 0, 0.25))
          tint
            .lerp(shadow, side > 0 ? 0.31 + 0.36 * bell(v - 0.64, 0.093) : 0.2 + 0.09 * bell(v - 0.39, 0.13))
            .lerp(brow, liner)
          tint.lerp(base, 0.63 * smooth(v, 0.7, 1)).lerp(base, 0.66 * smooth(abs(u - 0.5), 0.394, 0.5))
          return [
            x,
            y,
            depth(x, y) - d * (1 - v) ** 2 - 0.00008 - 0.00145 * feather * sin(v * PI) * (1 - v),
            tint,
          ]
        },
        true,
      )
    }
    surface(
      group,
      'lash' + s,
      38,
      4,
      matte,
      (u, v, f) => {
        const tip = max(0, u - 0.844) / 0.156
        const [x, y, d] = eye(min(1, u / 0.844), 1, f)
        const xx = x + tip * 0.003 * s,
          yy = y + tip * 0.002 + 0.0014 * (v - 0.55) * (1 - tip)
        return [xx, yy, depth(xx, yy) - d - 0.00085, brow.clone().multiplyScalar(0.31)]
      },
      true,
    )
    for (let j = 0; j < (slim ? 32 : 17); j++) {
      const u = 0.3 + j * (slim ? 0.022 : 0.042)
      const len = (0.0014 + u * (slim ? 0.0046 : 0.0024)) * (0.82 + 0.27 * sin(j * 9.23))
      // Lash fans share the lid's exact morph motion.
      for (const f of [0, 1]) {
        const [xx, yy, dd] = eye(u, 1, f)
        const buf = f ? closedLash : openLash
        buf.push(
          xx,
          yy,
          depth(xx, yy) - dd - 0.00084,
          xx + s * 0.00045,
          yy,
          depth(xx, yy) - dd - 0.00084,
          xx + s * len * u,
          yy + len * (0.78 - f),
          depth(xx, yy) - dd - 0.003,
        )
      }
    }
    // Hair-thin meniscus in the lower lid follows the blink shape.
    surface(
      group,
      'rim' + s,
      46,
      3,
      matte,
      (u, v, f) => {
        const [x, y, d] = eye(u, 0, f)
        const line = y - 0.00068 * v * sin(PI * u)
        return [
          x,
          line,
          depth(x, line) - d - 0.00018,
          base.clone().lerp(c(0xffe0d3), (0.1 + 0.53 * bell(u - 0.48, 0.24)) * (1 - v)),
        ]
      },
      true,
    )
    const browMesh = surface(group, 'brow' + s, 40, 6, matte, (u, v) => {
      const x = s * (0.013 + 0.051 * u),
        arc = sin(PI * u ** 1.45)
      const y =
        0.086 +
        s * 0.00085 +
        [0.005, 0.008, 0.003, 0.009, 0.006, 0.007][h] * arc +
        (slim ? 0.0035 : 0) -
        0.0024 * u +
        (v - 0.5) * (slim ? 0.005 : 0.0073) * (1 - u ** 2) * (0.24 + 0.76 * smooth(u, 0, 0.11))
      return [
        x,
        y,
        depth(x, y) - 0.0014,
        brow
          .clone()
          .lerp(
            base,
            0.12 +
              0.33 * (1 - smooth(u, 0, 0.18)) +
              0.32 * (v * 2 - 1) ** 4 +
              0.17 * sin(u * 168 - v * 6) ** 2,
          ),
      ]
    })
    browMesh.userData.sign = s
    follicles(browMesh, 205, () => {
      const u = rnd(),
        v = rnd() - 0.5,
        x = s * (0.013 + 0.05 * u)
      const arch = [0.005, 0.008, 0.003, 0.009, 0.006, 0.007][h]
      const y =
        0.086 +
        s * 0.00085 +
        arch * sin(PI * u ** 1.45) +
        (slim ? 0.0035 : 0) -
        0.0024 * u +
        v * (slim ? 0.0054 : 0.0076) * (1 - u * u)
      return [
        x,
        y,
        s * (0.001 + 0.0028 * u),
        0.0036 - 0.0058 * u,
        0.00025,
        0.00164,
        brow.clone().lerp(base, rnd() * 0.22),
      ]
    })
    surface(group, 'ala' + s, 28, 7, matte, (u, v) => {
      const x = s * (0.004 + 0.0105 * u) * nose ** 0.45
      const y = 0.0185 + 0.0029 * u * u - 0.0013 * sin(PI * u) + (0.0025 * v - 0.001) * sin(PI * u)
      return [
        x,
        y,
        depth(x, y) - 0.00037,
        c(0x2c1216).lerp(base, 0.28 + 0.62 * (1 - sin(PI * u)) + 0.31 * v * v),
      ]
    })
  }
  const fan = new T.BufferGeometry()
  fan.setAttribute('position', new T.Float32BufferAttribute(openLash, 3))
  fan.morphAttributes.position = [new T.Float32BufferAttribute(closedLash, 3)]
  fan.computeVertexNormals()
  const lashes = new T.Mesh(fan, new T.MeshBasicMaterial({ color: browHex, side: T.DoubleSide }))
  lashes.name = 'lashes'
  group.add(lashes)
  bake(details)
  group.add(
    hairstyle(h, trim, (a, y) => {
      const x = sample(profile, y, 1) * sin(a),
        front = sample(profile, y, 2)
      return [x, cos(a) > 0 ? depth(x, y) : front + (sample(profile, y, 3) - front) * 0.5 * (1 - cos(a))]
    }),
  )
  return group
}
