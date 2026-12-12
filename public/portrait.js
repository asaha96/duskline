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
  [0xa66041, 0.055, 0.083, 0.035, 0.0092, 1.15, 0x278375, 0x21131d, 0x872e37],
  [0x804f37, 0.076, 0.093, 0.036, 0.0078, 1.32, 0x774729, 0x180f15, 0x672c27],
  [0xe9aa8a, 0.053, 0.082, 0.034, 0.009, 0.93, 0x6d55b7, 0x412944, 0xad3751],
  [0xc68157, 0.061, 0.083, 0.034, 0.0082, 1, 0x417c72, 0x21191f, 0x954e3a],
  [0xe3a17a, 0.058, 0.085, 0.035, 0.0074, 0.9, 0x984526, 0x38151b, 0x9f1e39],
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
const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.64 })
skin.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 localPos;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPos=position;')
  shader.fragmentShader =
    'varying vec3 localPos;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
  float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  float speck=fract(sin(dot(floor(localPos*2300.),vec3(1.471,6.169,3.183)))*356.57);
  outgoingLight+=diffuseColor.rgb*(vec3(.13,.063,.055)+vec3(.28,.125,.098)*pow(1.-facing,2.));
  float grain=1.-smoothstep(.0003,.0018,length(fwidth(localPos)));
  outgoingLight*=1.+.099*(speck-.5)*grain;
  vec2 cheek=(vec2(abs(localPos.x),localPos.y)-vec2(.047,.042))*vec2(39.,65.);float warmth=exp(-dot(cheek,cheek));
  outgoingLight+=vec3(.033,.004,.003)*warmth;
  outgoingLight+=.026*pow(max(0.,dot(normal,normalize(normalize(vViewPosition)+vec3(.25,.71,.45)))),55.);
  #include <opaque_fragment>`,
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
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.58 })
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
    vec2 p=(irisCoord-vec2(sign(irisCoord.x)*${traits[h][3] - 0.0006},.06765)-look)/.00675;
    float r=length(p),angle=atan(p.y,p.x);
    vec3 color=iris*(.86-.51*p.y+.102*sin(angle*31.+r*9.)+.075*sin(65.*angle));
    color+=vec3(.068,.031,.009)*exp(-abs(.54-r)*12.)*(.7+.3*sin(angle*36.));
    color=mix(color,vec3(.009,.005,.014),.92*smoothstep(.72,.99,r));
    color=mix(vec3(.005,.003,.014),color,smoothstep(.39,.47,r));
    diffuseColor.rgb=mix(color,diffuseColor.rgb,smoothstep(.94,1.04,r));
    diffuseColor.rgb+=2.2*vec3(.9,1.,1.)*(1.-smoothstep(.08,.18,length(p-vec2(.24,.39))));
    diffuseColor.rgb+=.54*(1.-smoothstep(.02,.12,length(p+vec2(.46,.33))));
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
  const chin = slim ? -0.052 : -0.061
  // height, width, front and rear planes
  const profile = [
    [chin, 0.001, -0.079, -0.078],
    [chin + 0.005, 0.022, -0.09, -0.054],
    [chin + 0.019, jaw * 0.77, -0.094, -0.016],
    [-0.019, jaw + 0.002, -0.091, 0.019],
    [0.008, jaw + 0.014, -0.091, 0.056],
    [0.04, cheek - 0.002, -0.09, 0.087],
    [0.058, cheek, -0.089, 0.101],
    [0.078, cheek * 0.977, -0.088, 0.111],
    [0.1, cheek * 0.99, -0.092, 0.116],
    [0.132, cheek * 0.987, -0.091, 0.113],
    [0.164, 0.074, -0.071, 0.092],
    [0.187, 0.046, -0.041, 0.064],
    [0.2, 0.001, 0.009, 0.01],
  ]
  const eyeline = 0.067
  const half = slim ? 0.0169 : 0.0162
  function depth(x, y) {
    const a = abs(x),
      width = sample(profile, y, 1),
      lo = sample(profile, y, 2),
      hi = sample(profile, y, 3)
    const t = min(1, a / width),
      weight = sqrt(1 - t * t)
    const bridge =
      nose *
      (0.015 * bell(x, 0.011) * bell(y - 0.052, 0.032) +
        0.015 * bell(x, 0.011) * bell(y - 0.026, 0.011) +
        0.01 * bell(a - 0.011, 0.006) * bell(y - 0.022, 0.006))
    const orbit = 0.0062 * bell(a - space, 0.024) * bell(y - 0.07, 0.014)
    const ridge = 0.0048 * bell(a - 0.036, 0.028) * bell(y - 0.088, 0.011)
    const cheekbone = 0.0043 * bell(a - 0.049, 0.02) * bell(y - 0.047, 0.025)
    const fold = 0.0011 * bell(a - 0.017 + 0.39 * (y - 0.018), 0.004) * bell(y - 0.014, 0.017)
    const chinPad = 0.004 * bell(x, 0.02) * bell(y - chin - 0.014, 0.011)
    const muzzle = 0.0062 * bell(x, 0.029) * bell(y, 0.015)
    const groove = 0.0021 * bell(x, 0.0035) * bell(y - 0.011, 0.008)
    return (
      lo +
      (hi - lo) * 0.5 * (1 - weight ** 0.68) +
      (orbit + fold + groove - bridge - ridge - cheekbone - muzzle - chinPad) * smooth(weight, 0.13, 0.52)
    )
  }
  surface(group, 'complexion', 144, 124, skin, (u, v) => {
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
      tone.lerp(lip, 0.31 * cheekTint + 0.14 * bell(x, 0.017) * bell(y - 0.024, 0.009))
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
      tone.multiplyScalar(1 - 0.23 * smooth(y, 0.106, 0.155) - 0.1 * smooth(a, 0.058, 0.085))
    }
    if (h === 2) {
      const hairline = 0.146 - 0.072 * (a / 0.094) ** 2 + 0.003 * cos(190 * x)
      tone.lerp(brow, smooth(y, front ? hairline : 0.05, front ? hairline + 0.009 : 0.069))
    }
    if (front && h === 4 && y < 0.063 && y > 0.025)
      tone.lerp(brow, 0.21 * bell(y - 0.047, 0.011) * pow(abs(sin(453 * x + 19 * sin(y * 1800))), 15))
    return [x, y, z, tone]
  })
  const openLash = [],
    closedLash = []
  const mouth = slim ? 0.023 : 0.026
  const seamAt = (x, t) =>
    -0.003 +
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
          (sign > 0 ? 0.0044 + 0.0022 * bell(abs(x) - 0.006, 0.004) : 0.0071) *
          (h === 1 || h === 2 ? 1.23 : 1)
        const y = seam + sign * width * v * (1 - t * t)
        const tone = lip
          .clone()
          .lerp(base, h === 0 || h === 2 ? 0.46 : 0.08)
          .lerp(shadow, 0.83 * (1 - smooth(v, 0, 0.31)))
          .lerp(base, 0.56 * smooth(v, 0.7, 1))
        if (sign < 0) tone.multiplyScalar(1.28 + 0.46 * bell(x, 0.009) * bell(v - 0.54, 0.19))
        tone.multiplyScalar(1 + 0.067 * sin(u * 121 + v * 3))
        return [x, y, depth(x, y) - 0.0004 - (0.002 + 0.0028 * sin(PI * v)) * (1 - t * t), tone]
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
        round = max(0, 1 - t * t) ** 0.82
      const line = eyeline + [0.00045, 0.0018, -0.0006, 0.0015, 0.0012, 0.00235][h] * t - 0.0008 * t * t
      const y = line + 1.12 * height * round * ((v - 0.4) * (1 - f) - 0.185 * f)
      const offset = (0.00038 + 0.00265 * round * (0.73 + 0.27 * sin(v * PI))) * (1 - 0.63 * f)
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
          c(0xffede0).multiplyScalar(0.86 - 0.394 * v ** 3 - 0.31 * (u * 2 - 1) ** 4),
        ]
      },
      true,
    )
    for (const side of [-1, 1]) {
      surface(
        group,
        'lid' + s + ':' + side,
        36,
        12,
        matte,
        (u, v, f) => {
          const [x, line, d] = eye(u, side === 1 ? 1 : 0, f)
          const y = line + side * (side === 1 ? 0.0085 + 0.004 * f : 0.0055) * v
          const tint = base.clone()
          const liner = side === 1 ? 1 - smooth(v, 0.07, slim ? 0.26 : 0.18) : 0.43 * (1 - smooth(v, 0, 0.25))
          tint.lerp(shadow, side > 0 ? 0.26 + 0.26 * bell(v - 0.77, 0.084) : 0.16).lerp(brow, liner)
          tint.lerp(base, 0.92 * smooth(v, 0.7, 1)).lerp(base, 0.66 * smooth(abs(u - 0.5), 0.394, 0.5))
          return [x, y, depth(x, y) - d * (1 - v) ** 2 - 0.00008 - 0.00033 * sin(v * PI), tint]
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
        const xx = x + tip * 0.005 * s,
          yy = y + tip * 0.004 + 0.0014 * (v - 0.55) * (1 - tip)
        return [xx, yy, depth(xx, yy) - d - 0.00085, brow.clone().multiplyScalar(0.31)]
      },
      true,
    )
    for (let j = 0; j < (slim ? 13 : 7); j++) {
      const u = 0.3 + j * (slim ? 0.054 : 0.103)
      const len = 0.0012 + u * (slim ? 0.0034 : 0.0012)
      // Lash fans share the lid's exact morph motion.
      for (const f of [0, 1]) {
        const [xx, yy, dd] = eye(u, 1, f)
        const buf = f ? closedLash : openLash
        buf.push(
          xx,
          yy,
          depth(xx, yy) - dd - 0.00084,
          xx + s * 0.00074,
          yy,
          depth(xx, yy) - dd - 0.00084,
          xx + s * len * u,
          yy + len * (0.67 - f),
          depth(xx, yy) - dd - 0.003,
        )
      }
    }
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
        brow.clone().lerp(base, 0.36 * (1 - smooth(u, 0, 0.16)) + 0.084 * sin(u * 137 + v * 5) ** 2),
      ]
    })
    browMesh.userData.sign = s
    const nostril = [0.005, 0.008, 0.012, 0.014].map((a, i) => {
      const y = [0.0188, 0.0182, 0.0189, 0.0208][i]
      return [a * s, y, depth(a, y) - 0.0006]
    })
    sweep(details, 0x482024, nostril, 0.0011, 0.00055)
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
