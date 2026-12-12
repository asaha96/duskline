import * as T from './three.module.js'
import { node, oval, gem, hoop, form, sweep, bake } from './sculpt.js'
const { sin, cos, abs, PI, exp, pow } = Math
const smooth = T.MathUtils.smoothstep
const headCache = new Map(),
  bodyCache = new Map()
const dark = 0x101423,
  carbon = 0x20283b,
  steel = 0x59677d,
  gold = 0xdb9f50
const colors = new Map()
function rgb(c) {
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}
// Cross sections are height, lateral and sagittal radii, then offsets in Z and X.
function section(profile, y) {
  let j = 1
  while (j < profile.length - 1 && y > profile[j][0]) j++
  const a = profile[j - 1],
    b = profile[j],
    prev = profile[Math.max(0, j - 2)],
    next = profile[Math.min(profile.length - 1, j + 1)]
  const u = (y - a[0]) / (b[0] - a[0])
  return [1, 2, 3, 4].map((k) => {
    const A = a[k] || 0,
      B = b[k] || 0
    return (
      A +
      (B - A) * u * u * (3 - 2 * u) +
      0.5 * u * (1 - u) * ((1 - u) * (B - (prev[k] || 0)) - u * ((next[k] || 0) - A))
    )
  })
}
function builder() {
  const region = [],
    pos = [],
    col = [],
    idx = [],
    joints = [],
    weights = []
  function loft(profile, rows, slices, paint, bind) {
    const start = pos.length / 3,
      zone = rows === 98 ? 1 : rows === 88 ? 2 : 3
    for (let row = 0; row <= rows; row++) {
      const y = T.MathUtils.lerp(profile[0][0], profile.at(-1)[0], row / rows)
      const [w, d, z, x] = section(profile, y)
      const [jointA, jointB = jointA, mix = 0] = bind(y)
      for (let j = 0; j < slices; j++) {
        const a = (2 * PI * j) / slices
        const p = { x: x + w * sin(a), y, z: z + d * cos(a), a, w, d, l: 1 }
        const color = rgb(paint(p))
        pos.push(p.x, p.y, p.z)
        region.push(zone, Math.sign(p.x) * sin(a), cos(a), p.l)
        col.push(color.r * p.l, color.g * p.l, color.b * p.l)
        joints.push(jointA, jointB, 0, 0)
        weights.push(1 - mix, mix, 0, 0)
        if (row < rows) {
          const i = start + row * slices + j,
            next = start + row * slices + ((j + 1) % slices)
          idx.push(i, next, i + slices, next, next + slices, i + slices)
        }
      }
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('panel', new T.Float32BufferAttribute(region, 4))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  return { loft, finish }
}
function skinMaterial(metalness, roughness) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, metalness, roughness, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 coord;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoord=position;')
    shader.fragmentShader =
      'varying vec3 coord;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    float grain=sin(1900.*coord.y)*sin(1420.*(coord.x-coord.z));
    diffuseColor.rgb*=.97+.046*grain;
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=rim*vec3(.11,.158,.22);
    #include <opaque_fragment>`,
        )
  }
  return mat
}
const skinMat = skinMaterial(0.015, 0.73),
  materials = []
function fabric(h, c, trim) {
  if (materials[h]) return materials[h]
  const m = skinMaterial(0.22, 0.49),
    base = m.onBeforeCompile
  m.customProgramCacheKey = () => 'panelShader'
  m.onBeforeCompile = (shader) => {
    base(shader)
    const jacket = [0x293850, 0x10a6a7, 0xbf4521, 0x552578, 0xe59314, 0x8c1e3c][h]
    const lining = [0x962526, 0xe0d7bc, 0x3c2431, 0xc1a1d5, 0x154351, 0x402345][h]
    Object.assign(shader.uniforms, {
      jacket: { value: rgb(jacket) },
      lining: { value: rgb(lining) },
      accent: { value: rgb(trim) },
      suit: { value: rgb(c) },
    })
    shader.vertexShader =
      'attribute vec4 panel; varying vec4 panelUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npanelUV=panel;')
    shader.fragmentShader =
      'uniform vec3 jacket,lining,accent,suit; varying vec4 panelUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    vec3 black=vec3(.008,.011,.021), navy=vec3(.022,.029,.056), metal=vec3(.72,.34,.087);
    float x=abs(coord.x), y=coord.y, flank=panelUV.y, front=-panelUV.z;
    vec3 cloth=navy;
    if(panelUV.x<1.5){
      float panelEdge=x-.039-.48*abs(y-1.112);
      float chevron=y-.57*x;
      cloth=chevron>1.228?jacket:suit;
      if(abs(chevron-1.214)<.009)cloth=accent;
      if(abs(chevron-1.23)<.005)cloth=lining;
      if(x<.003) cloth=metal;
      if(panelEdge>0.)cloth=y>1.215&&x>.155?jacket:mix(black,navy,smoothstep(.08,.23,x));
      if(abs(panelEdge)<.0036)cloth=metal;
      if(y<.978)cloth=navy;
      if(front>0.&&y>1.35+x*.33)cloth=y>1.357+x*.33?black:accent;
      if(y>1.44)cloth=y<1.448?metal:black;
      if(y<1.21&&y>1.01&&panelEdge>.01)cloth*=.78+.21*sin(230.*(y-.38*x));
    }else if(panelUV.x<2.5){
      float line=abs(y-.498-.04*front);
      cloth=flank>.64?(flank<.725?lining:jacket):(front<-.4||y>.83?black:navy);
      if(abs(y-.73+.053*front)<.016)cloth=coord.x>0.?vec3(.07,.025,.02):navy;
      if(line<.039)cloth=line<.031?navy:accent;
      if(y<.421){
        cloth=flank>.52?jacket:black;
        if(front>.77)cloth=front>.96?vec3(.097,.129,.196):navy;
        if(y>.412||abs(y-.18)<.005)cloth=metal;
      }
    }else{
      float band=y-.037*flank+.012*front;
      cloth=flank<-.5?navy:jacket;
      if(y>1.284&&y<1.31)cloth=lining;
      if(band>1.338)cloth=band<1.353?accent:(band<1.379?black:(band<1.387?metal:jacket));
      if(y<1.145)cloth=black;
    }
    diffuseColor.rgb=panelUV.w*cloth;
   `,
      )
  }
  materials[h] = m
  return m
}
function body(h, b, slim) {
  const { loft, finish } = builder()
  const big = h === 2,
    waist = slim ? 0.122 : big ? 0.179 : 0.148
  loft(
    [
      [0.824, 0.064, 0.052],
      [0.884, 0.153, 0.106, 0.009],
      [0.96, slim ? 0.166 : 0.172, 0.115, 0.01],
      [1.075, waist, 0.096],
      [1.162, waist + 0.007, 0.101],
      [1.23, 0.164, 0.12],
      [1.315, slim ? 0.179 : 0.212, 0.129],
      [1.39, slim ? 0.184 : 0.232, 0.102, 0.009],
      [1.437, 0.144, 0.088, 0.01],
      [1.48, 0.063, 0.059],
      [1.531, 0.055, 0.051],
      [1.56, 0.04, 0.04],
    ],
    98,
    64,
    (p) => {
      const x = abs(p.x),
        y = p.y,
        fr = -cos(p.a)
      const fold = sin(y * 139 + sin(p.a * 3) * 1.6) * 0.0031 * exp(-pow((y - 1.088) / 0.089, 2))
      p.z += cos(p.a) * fold
      p.l = 0.91 + 0.085 * sin(p.a * 8) + fold * 28
      if (slim && fr > 0) p.z -= 0.035 * exp(-pow((x - 0.071) / 0.068, 2) - pow((y - 1.294) / 0.059, 2)) * fr
      return dark
    },
    (y) =>
      y < 1.16 ? [b.Pelvis, b.Spine, smooth(y, 0.96, 1.16)] : [b.Spine, b.Spine2, smooth(y, 1.16, 1.31)],
  )
  for (const s of [-1, 1]) {
    const n = s === 1 ? 'R' : 'L',
      thigh = b[n + 'Thigh'],
      calf = b[n + 'Calf'],
      foot = b[n + 'Foot']
    const hip = 0.091 * s,
      knee = 0.105 * s,
      ankle = 0.108 * s
    loft(
      [
        [0.069, 0.035, 0.047, 0.011, ankle],
        [0.148, 0.049, 0.053, 0.012, ankle],
        [0.23, 0.052, 0.059, 0.021, ankle],
        [0.325, 0.074, 0.081, 0.026, ankle],
        [0.402, 0.066, 0.072, 0.015, knee],
        [0.476, 0.061, 0.071, -0.008, knee],
        [0.507, 0.064, 0.074, -0.019, knee],
        [0.548, 0.066, 0.079, -0.01, knee],
        [0.63, 0.079, 0.091, -0.006, knee],
        [0.76, 0.096, 0.107, 0.009, hip],
        [0.85, 0.094, 0.11, 0.011, hip],
        [0.914, 0.08, 0.09, 0.012, hip],
        [0.96, 0.048, 0.056, 0.006, 0.07 * s],
      ],
      88,
      36,
      (p) => {
        p.l = 0.91 + 0.068 * sin(9 * p.a) + 0.05 * sin(p.y * 200) * exp(-pow((p.y - 0.17) / 0.085, 2))
        return dark
      },
      (y) =>
        y < 0.28
          ? [foot, calf, smooth(y, 0.083, 0.16)]
          : y < 0.69
            ? [calf, thigh, smooth(y, 0.434, 0.565)]
            : [thigh, b.Pelvis, smooth(y, 0.829, 0.96)],
    )
    const shoulder = slim ? 0.181 : big ? 0.239 : 0.208,
      elbow = shoulder + 0.048,
      wrist = elbow + 0.014,
      r = big ? 0.102 : slim ? 0.068 : 0.08
    const upper = b[n + 'UpperArm'],
      lower = b[n + 'Forearm'],
      hand = b[n + 'Hand']
    loft(
      [
        [0.866, 0.038, 0.039, -0.053, wrist * s],
        [0.958, 0.05, 0.064, -0.028, wrist * s],
        [1.047, 0.062, 0.071, -0.009, elbow * s],
        [1.124, 0.052, 0.058, 0.013, elbow * s],
        [1.18, 0.05, 0.059, 0.017, elbow * s],
        [1.258, r * 0.87, r * 0.98, 0.018, (shoulder + 0.024) * s],
        [1.36, r, r * 1.15, 0.014, shoulder * s],
        [1.409, r * 1.03, r * 1.17, 0.008, shoulder * s],
        [1.448, r * 0.86, r, 0.005, (shoulder - 0.009) * s],
        [1.46, r * 0.64, r * 0.76, 0.006, (shoulder - 0.019) * s],
        [1.468, 0.006, 0.009, 0.01, (shoulder - 0.028) * s],
      ],
      62,
      36,
      (p) => {
        const y = p.y,
          dir = sin(p.a) * s,
          z = cos(p.a)

        if (y < 1.145) return dark
        p.l = 0.88 + 0.093 * sin(8 * p.a)
        if (y < 1.233) {
          const a = 0.004 * sin(y * 161 + 3 * sin(p.a))
          p.x += a * sin(p.a)
          p.z += a * z
        }
        return dark
      },
      (y) =>
        y < 1.02
          ? [hand, lower, smooth(y, 0.874, 0.931)]
          : y < 1.29
            ? [lower, upper, smooth(y, 1.076, 1.193)]
            : [upper, b.Spine2, 0.18 * smooth(y, 1.395, 1.475)],
    )
  }
  return finish()
}
// The nose, brow, cheeks, eye sockets and jaw are displacements on one face.
function sculptHead(h, slim, trim) {
  const skin = [0xb77757, 0x985338, 0x754532, 0xedac89, 0xcc8259, 0xe69a74][h]
  const hair = [0x291a23, 0x231626, 0x21181c, 0xdde0fa, 0x292034, 0x311426][h]
  const shine = [0x48302a, 0x523038, 0x362634, 0x9f9eba, 0x60423c, 0x8b243c][h]
  const { loft, finish } = builder(),
    group = new T.Group()
  const profile = [
    [-0.053, 0.007, 0.014, -0.073],
    [-0.046, 0.03, 0.044, -0.047],
    [-0.021, slim ? 0.051 : 0.067, 0.072, -0.018],
    [0.015, 0.072, 0.086, -0.007],
    [0.052, 0.086, 0.096, 0.001],
    [0.091, 0.086, 0.101, 0.01],
    [0.125, 0.086, 0.099, 0.008],
    [0.163, 0.077, 0.086, 0.011],
    [0.187, 0.052, 0.064, 0.013],
    [0.201, 0.001, 0.004, 0.014],
  ]
  const gaussian = (x, w) => exp(-(x * x) / (w * w))
  function depth(x, y) {
    const [w, d, z] = section(profile, y),
      a = abs(x)
    const front = Math.sqrt(Math.max(0, 1 - (x / w) ** 2))
    const nose =
      0.017 * gaussian(x, 0.012) * gaussian(y - 0.049, 0.038) +
      0.022 * gaussian(x, 0.015) * gaussian(y - 0.026, 0.013)
    const cheek = 0.008 * gaussian(a - 0.052, 0.019) * gaussian(y - 0.043, 0.02)
    const lid = 0.007 * gaussian(a - 0.035, 0.022) * gaussian(y - 0.075, 0.011)
    const brow = 0.008 * gaussian(a - 0.038, 0.024) * gaussian(y - 0.092, 0.01)
    const lip = 0.009 * gaussian(a, 0.022) * gaussian(y + 0.001, 0.011)
    return z - d * front - (nose + cheek + brow + lip - lid) * smooth(front, 0.2, 0.7)
  }
  loft(
    profile,
    86,
    96,
    (p) => {
      const x = abs(p.x),
        y = p.y
      if (cos(p.a) < 0) {
        p.z = depth(p.x, y)
        p.l =
          0.98 -
          0.24 * gaussian(x - 0.038, 0.032) * gaussian(y - 0.08, 0.013) -
          0.12 * gaussian(y - 0.018, 0.006) * gaussian(x, 0.015)
        if (h === 0) p.l *= 1 - 0.47 * smooth(0.032 - y + 0.18 * x, 0, 0.066)
      }
      return skin
    },
    () => [0],
  )
  group.add(new T.Mesh(finish(), skinMat))
  const details = new T.Group()
  group.add(details)
  const curve = (col, pts, r, e = r) =>
    sweep(
      details,
      col,
      pts.map(([x, y, d]) => [x, y, depth(x, y) - d]),
      r,
      e,
    )
  for (const s of [-1, 1]) {
    oval(details, skin, s * 0.084, 0.041, 0.005, 0.014, 0.028, 0.016)
    oval(details, 0x8d5348, s * 0.094, 0.042, 0.002, 0.005, 0.017, 0.011)
    if (slim) gem(details, gold, s * 0.091, 0.009, -0.006, 0.006, 0.016, 0.006)
    const eye = node(details, 'eye' + s, s * 0.036, 0.067, depth(0.036, 0.067) - 0.0024)
    eye.rotation.y = -s * 0.39
    eye.rotation.z = s * 0.138
    oval(eye, 0xf1e6d7, 0, 0, 0, 0.018, 0.0085, 0.0053)
    oval(
      eye,
      h === 3 ? 0x553481 : h === 1 ? 0x276765 : 0x4c3525,
      -s * 0.002,
      0,
      -0.005,
      0.0075,
      0.008,
      0.0024,
    )
    oval(eye, 0x150e1b, -s * 0.002, 0.0004, -0.007, 0.0041, 0.005, 0.001)
    oval(eye, 0xfffbe3, -s * 0.002 - 0.002, 0.003, -0.008, 0.0018, 0.0018, 0.001, 0, 0, 0, true)
    sweep(
      eye,
      0x2b1520,
      [
        [-s * 0.019, -0.001, -0.003],
        [0, 0.008, -0.004],
        [s * 0.014, 0.005, -0.004],
        [s * 0.024, 0.008, -0.003],
      ],
      0.0024,
      0.0007,
    )
    sweep(
      eye,
      0x7e4440,
      [
        [-s * 0.016, -0.002, -0.003],
        [0, -0.007, -0.003],
        [s * 0.018, 0.002, -0.002],
      ],
      0.001,
      0.0006,
    )
    curve(
      h === 3 ? 0x543647 : hair,
      [
        [s * 0.014, 0.087, 0.002],
        [s * 0.038, 0.094, 0.002],
        [s * 0.052, 0.095, 0.002],
        [s * 0.067, 0.087, 0.002],
      ],
      slim ? 0.0044 : 0.006,
      0.0008,
    )
    curve(
      0x6a3532,
      [
        [s * 0.006, 0.018, 0.0004],
        [s * 0.012, 0.018, 0.0009],
        [s * 0.015, 0.02, 0.0002],
      ],
      0.0014,
      0.0006,
    )
    curve(
      slim ? 0x9b3443 : 0x693434,
      [
        [0, -0.001, 0.001],
        [s * 0.008, 0.001, 0.002],
        [s * 0.023, -0.002, 0.001],
      ],
      0.0036,
      0.0006,
    )
    curve(
      0x521f2b,
      [
        [0, -0.004, 0.003],
        [s * 0.012, -0.004, 0.002],
        [s * 0.023, -0.002, 0.001],
      ],
      0.001,
      0.0006,
    )
  }
  curve(
    slim ? 0xd66062 : 0xab6155,
    [
      [-0.017, -0.005, 0.001],
      [0, -0.009, 0.001],
      [0.017, -0.005, 0.001],
    ],
    0.0026,
  )
  // Layered swept locks have tapered tips and two shades of strand highlights.
  if (h !== 4) oval(details, hair, 0, 0.144, 0.032, 0.092, 0.074, 0.095)
  if (h !== 4) oval(details, hair, 0, 0.095, 0.075, 0.086, 0.107, 0.062)
  if (h === 1) {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        d = Math.sqrt(i / 31)
      oval(
        details,
        i % 4 ? hair : shine,
        0.088 * d * sin(a),
        0.185 + 0.084 * cos(i * 1.2),
        0.121 + 0.084 * d * cos(a),
        0.057,
        0.064,
        0.061,
      )
    }
    hoop(details, gold, 0, 0.159, 0.099, 0.076, 0.01, 1.03)
  }
  const length = [0.08, 0.13, 0.03, 0.38, 0.11, 0.29][h]
  for (const s of [-1, 1]) {
    const count = h === 2 || h === 4 ? 0 : 18
    for (let j = 0; j < count; j++) {
      const f = j / count,
        y = 0.126 - 0.08 * f
      const path = [
        [s * (0.002 + 0.014 * f), 0.158 + j * 0.002, -0.081 + 0.149 * f],
        [s * 0.049, 0.188 + 0.018 * sin(f * PI), -0.064 + 0.16 * f],
        [s * (0.083 + 0.018 * f), y + 0.015, -0.051 + f * 0.171],
        [s * (0.087 + 0.01 * sin(j)), 0.068 - 0.04 * f, -0.021 + f * 0.155],
        [s * (0.072 + 0.014 * cos(j)), 0.092 - length * (0.55 + 0.45 * f), 0.018 + f * 0.128],
      ]
      if (h === 1 || h === 3 || h === 5) {
        path[1][1] += 0.018 * sin(PI * f)
        path[3][0] += s * 0.008 * sin(j)
      }
      if (h === 3 || h === 5) {
        path.push([s * (0.114 + 0.052 * f), 0.065 - length * (0.8 + 0.2 * f), 0.058 + 0.13 * f])
        path[4][0] += s * 0.043 + 0.008 * sin(j)
        path[4][2] -= 0.048
        if (f > 0.52)
          path.push([s * (0.156 + 0.023 * sin(j)), -length - (0.03 * j) / 18, 0.207 + 0.033 * sin(j)])
      }
      if (h === 3) {
        path[3][0] += s * 0.018 * cos(j * 0.6)
        path[4][2] -= 0.045 * cos(j * 0.7)
      }
      sweep(details, j % 4 === 0 ? shine : hair, path, 0.019 + 0.006 * sin(j * 4), 0.0011, false, 7)
      if (slim)
        sweep(
          details,
          j % 3 ? hair : shine,
          path.map(([x, y, z]) => [x + s * 0.008, y + 0.013, z - 0.013]),
          0.005,
          0.0005,
          false,
          5,
        )
    }
  }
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
          [s * 0.065, 0.123, -0.068],
          [s * 0.082, 0.159, -0.066],
          [s * 0.092, 0.206, -0.038],
          [s * 0.089, 0.24, -0.003],
        ],
        0.016,
        0.0006,
      )
  }
  if (h === 4) {
    // Sealed amber courier helmet with a single curved smoked lens.
    form(
      details,
      0xf2a321,
      [
        [-0.062, 0.066, 0.079],
        [-0.03, 0.097, 0.111],
        [0.082, 0.118, 0.139],
        [0.165, 0.103, 0.122],
        [0.207, 0.072, 0.092],
        [0.226, 0.005, 0.01],
      ],
      44,
    )
    oval(details, 0x081322, 0, 0.074, -0.069, 0.112, 0.081, 0.094)
    sweep(
      details,
      trim,
      [
        [-0.096, 0.069, -0.114],
        [0, 0.057, -0.163],
        [0.096, 0.069, -0.114],
      ],
      0.005,
      0.005,
      true,
    )
    for (const s of [-1, 1]) oval(details, carbon, 0.111 * s, 0.047, 0.004, 0.019, 0.058, 0.049)
  }
  bake(details)
  return group
}

function extremities(h, slim, trim) {
  const kit = {}
  for (const s of [-1, 1]) {
    const n = s === 1 ? 'R' : 'L',
      glove = new T.Group(),
      boot = new T.Group(),
      leg = new T.Group()
    kit[n + 'Hand'] = glove
    kit[n + 'Foot'] = boot
    kit[n + 'Calf'] = leg
    oval(glove, dark, 0, -0.043, -0.012, 0.033, 0.064, 0.049)
    for (let j = 0; j < 4; j++) {
      const z = -0.045 + j * 0.021,
        len = [0.144, 0.15, 0.142, 0.13][j]
      sweep(
        glove,
        carbon,
        [
          [s * 0.004, -0.065, z],
          [s * 0.004, -0.109, z - 0.004],
          [-s * 0.021, -len, z + 0.004],
          [-s * 0.041, -len + 0.012, z + 0.005],
        ],
        0.012,
        0.008,
      )
      oval(glove, steel, s * 0.019, -0.085, z, 0.009, 0.016, 0.01)
    }
    sweep(
      glove,
      carbon,
      [
        [-0.009 * s, -0.022, -0.033],
        [-0.028 * s, -0.055, -0.066],
        [-0.042 * s, -0.086, -0.048],
      ],
      0.018,
      0.012,
    )
    form(
      boot,
      dark,
      [
        [-0.105, 0.056, 0.138, -0.054],
        [-0.083, 0.062, 0.144, -0.054],
        [-0.052, 0.062, 0.135, -0.053],
        [-0.012, 0.054, 0.089, -0.018],
        [0.064, 0.05, 0.055, 0.009],
      ],
      32,
    )
    form(
      boot,
      steel,
      [
        [-0.103, 0.059, 0.141, -0.054],
        [-0.092, 0.062, 0.144, -0.054],
      ],
      32,
    )
    sweep(
      boot,
      trim,
      [
        [s * 0.051, -0.072, 0.015],
        [s * 0.061, -0.069, -0.077],
        [s * 0.038, -0.068, -0.169],
      ],
      0.004,
      0.002,
      true,
    )
    oval(leg, carbon, 0, 0, -0.064, 0.062, 0.08, 0.031)
    gem(leg, steel, 0, 0, -0.089, 0.038, 0.05, 0.012)
    for (let j = 0; j < 6; j++) {
      const y = -0.292 + 0.029 * j
      sweep(
        leg,
        j === 5 ? gold : steel,
        [
          [-0.03, y, -0.032],
          [0, y - 0.014, -0.038],
          [0.03, y, -0.032],
        ],
        0.003,
      )
    }
  }
  for (const piece of Object.values(kit)) bake(piece)
  return kit
}
export function human(h, color, trim) {
  const slim = [1, 3, 5].includes(h),
    root = new T.Group(),
    b = {},
    indices = {},
    bones = []
  function joint(name, parent, x, y, z) {
    const item = new T.Bone()
    item.name = name
    indices[name] = bones.length
    bones.push(item)
    item.position.set(x, y, z)
    if (parent) item.position.sub(b[parent].userData.p)
    item.userData.p = new T.Vector3(x, y, z)
    ;(b[parent] || root).add(item)
    b[name] = item
  }
  joint('Pelvis', null, 0, 0.924, 0)
  joint('Spine', 'Pelvis', 0, 1.102, 0)
  joint('Spine2', 'Spine', 0, 1.302, 0)
  joint('Neck', 'Spine2', 0, 1.468, 0.003)
  joint('Head', 'Neck', 0, 1.542, -0.012)
  for (const s of [-1, 1]) {
    const n = s === 1 ? 'R' : 'L',
      arm = slim ? 0.181 : h === 2 ? 0.239 : 0.208
    joint(n + 'Thigh', 'Pelvis', s * 0.091, 0.905, 0)
    joint(n + 'Calf', n + 'Thigh', s * 0.105, 0.5, -0.016)
    joint(n + 'Foot', n + 'Calf', s * 0.108, 0.105, 0.012)
    joint(n + 'UpperArm', 'Spine2', s * arm, 1.398, 0.008)
    joint(n + 'Forearm', n + 'UpperArm', s * (arm + 0.048), 1.137, 0.015)
    joint(n + 'Hand', n + 'Forearm', s * (arm + 0.062), 0.887, -0.051)
  }
  if (!bodyCache.has(h)) {
    bodyCache.set(h, body(h, indices, slim, color, trim))
    headCache.set(h, { Head: sculptHead(h, slim, trim), ...extremities(h, slim, trim) })
  }
  const mesh = new T.SkinnedMesh(bodyCache.get(h), fabric(h, color, trim))
  root.add(mesh)
  root.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  for (const [bone, model] of Object.entries(headCache.get(h))) b[bone].add(model.clone())
  const width = [1.05, 1, 1.22, 0.98, 1, 1][h]
  root.scale.set(width, 1, h === 2 ? 1.23 : 1)
  b.Head.scale.x = 1 / width
  return { root, b, slim, dispose: () => mesh.skeleton.dispose() }
}

// Periodic Hermite curves for heel strike, load, toe-off, recovery and knee drive.
// A stance leg extends toward the floor while the other foot clears it.
function cycle(samples, p) {
  const n = samples.length,
    t = p * n,
    i = Math.floor(t),
    u = t - i
  const a = samples[i % n],
    b = samples[(i + 1) % n]
  return (
    T.MathUtils.lerp(a, b, u * u * (3 - 2 * u)) +
    0.5 * u * (1 - u) * ((1 - u) * (b - samples[(i + n - 1) % n]) - u * (samples[(i + 2) % n] - a))
  )
}
const hip = [0.68, 0.31, -0.12, -0.46, -0.27, 0.31, 0.94, 1.02]
const knee = [-0.57, -0.78, -0.51, -0.53, -1.17, -1.98, -1.75, -1.09]
const ankle = [-0.12, 0.36, 0.58, 0.35, 0.45, 0.64, 0.29, 0.01]
const rise = [0.853, 0.827, 0.837, 0.91, 0.853, 0.827, 0.837, 0.91]
export function locomotion(b, slim) {
  return (t, phase, weight) => {
    const a = phase * 2 * PI,
      breath = sin(2.23 * t),
      stride = cos(a),
      idle = 1 - weight
    b.Pelvis.rotation.set(
      0.02,
      0.193 * stride * weight - 0.123 * idle,
      0.063 * sin(a) * weight + 0.025 * idle,
    )
    b.Spine.rotation.set(
      -0.186 * weight + 0.018 * breath,
      -0.166 * stride * weight + 0.14 * idle,
      -0.045 * sin(a) * weight,
    )
    b.Spine2.rotation.set(
      -0.097 * weight + 0.021 * breath,
      -0.25 * stride * weight + 0.155 * idle,
      0.018 * sin(t * 1.9),
    )
    b.Head.rotation.set(
      0.18 * weight - 0.027 * breath,
      0.173 * stride * weight - 0.146 * idle,
      -0.021 * breath,
    )
    for (const s of [-1, 1]) {
      const n = s === 1 ? 'R' : 'L',
        p = (phase + (s === 1 ? 0 : 0.5)) % 1
      const blend = (x, v) => T.MathUtils.lerp(x, cycle(v, p), weight)
      b[n + 'Thigh'].rotation.set(blend(0.098 + s * 0.097, hip), -0.07 * s, s * (0.096 - 0.077 * weight))
      b[n + 'Calf'].rotation.x = blend(-0.178, knee)
      b[n + 'Foot'].rotation.set(blend(0.08 - s * 0.079, ankle), -0.099 * s, 0)
      b[n + 'UpperArm'].rotation.set(
        -0.156 - 0.616 * weight * cos(2 * PI * p - 0.14) + 0.026 * breath,
        -s * (0.06 + 0.15 * weight),
        s * (0.098 + 0.035 * breath),
      )
      b[n + 'Forearm'].rotation.set(
        0.24 + 0.94 * weight + 0.15 * weight * sin(2 * PI * p),
        -0.115 * s,
        -0.073 * s,
      )
      b[n + 'Hand'].rotation.set(-0.16 - 0.16 * weight, 0, -0.04 * s)
    }
    return T.MathUtils.lerp(0.911 + 0.003 * breath, cycle(rise, phase), weight)
  }
}
