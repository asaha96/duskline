import * as T from './three.module.js'
import { node, oval, gem, hoop, form, sweep, plate, bake } from './sculpt.js'
const P = Math.PI,
  H = P / 2,
  { sin, cos } = Math,
  sides = [-1, 1]
const night = 0x17152b,
  shadow = 0x090a18,
  iron = 0x454162,
  red = 0xb5243c,
  wing = 0x761434,
  gold = 0xd39643,
  bronze = 0x844130,
  bone = 0xffdda3,
  hot = 0xff4e24,
  amber = 0xffc752,
  ice = 0x42fff8,
  pink = 0xff4670
export const mobNames = ['Cinder Imp', 'Watch Eye', 'Furnace Brute']
function eyes(g, height, z, gap, r, c) {
  for (let s of sides) {
    oval(g, shadow, gap * s, height, z, r * 1.25, r * 0.73, r * 0.42, 0, s * 0.21, s * 0.29)
    oval(g, c, gap * s, height, z + r * 0.18, r, r * 0.41, r * 0.41, 0, s * 0.21, s * 0.29, true)
    oval(g, bone, gap * s, height, z + r * 0.58, r * 0.14, r * 0.26, r * 0.06, 0, 0, 0, true)
  }
}
function claw(g, x, y, z, size, c) {
  const hand = node(g, '', x, y, z)
  hand.scale.setScalar(size)
  oval(hand, c, 0, 0, 0, 0.202, 0.207, 0.179)
  for (let j = -1; j <= 1; j++) {
    sweep(
      hand,
      c,
      [
        [j * 0.112, -0.021, 0.088],
        [j * 0.166, -0.183, 0.142],
        [j * 0.132, -0.284, 0.217],
      ],
      0.073,
      0.052,
    )
    sweep(
      hand,
      bone,
      [
        [j * 0.132, -0.284, 0.217],
        [j * 0.126, -0.34, 0.306],
        [j * 0.103, -0.31, 0.391],
      ],
      0.052,
      0.001,
    )
  }
}
function imp(g) {
  const face = node(g, 'face', 0, 0.114, 0)
  oval(face, night, 0, 0, 0, 0.538, 0.49, 0.429)
  form(face, shadow, [
    [-0.453, 0.113, 0.092, 0.197],
    [-0.326, 0.284, 0.214, 0.168],
    [-0.143, 0.47, 0.304, 0.079],
    [0.074, 0.507, 0.379, 0.039],
    [0.282, 0.377, 0.289, 0.021],
  ])
  eyes(face, 0.026, 0.391, 0.221, 0.153, hot)
  for (let s of sides) {
    sweep(
      face,
      red,
      [
        [s * 0.288, 0.259, 0],
        [s * 0.471, 0.438, -0.039],
        [s * 0.536, 0.702, -0.105],
        [s * 0.493, 0.816, -0.119],
      ],
      0.149,
      0.004,
    )
    sweep(
      face,
      red,
      [
        [s * 0.052, -0.088, 0.433],
        [s * 0.271, 0.142, 0.37],
        [s * 0.566, 0.266, 0.12],
      ],
      0.057,
      0.036,
    )
    plate(
      face,
      wing,
      [
        [s * 0.38, 0.032],
        [s * 0.82, 0.242],
        [s * 0.594, -0.107],
        [s * 0.39, -0.15],
      ],
      -0.074,
      0.082,
    )
    for (let j = 0; j < 3; j++)
      sweep(
        face,
        bone,
        [
          [s * (0.046 + 0.079 * j), -0.212 + 0.019 * j, 0.376],
          [s * (0.047 + 0.074 * j), -0.31 + 0.017 * j, 0.383],
        ],
        0.035,
        0.001,
      )
    const fin = node(g, 'wing' + s, s * 0.386, 0.074, -0.201)
    const path = [
      [s * 0.014, 0],
      [s * 0.291, 0.38],
      [s * 0.884, 0.434],
      [s * 0.676, 0.128],
      [s * 0.664, -0.219],
      [s * 0.377, -0.158],
      [s * 0.219, -0.408],
      [s * 0.032, -0.225],
    ]
    plate(fin, wing, path, -0.036, 0.052)
    for (let j of [2, 4, 6])
      sweep(
        fin,
        red,
        [
          [0, -0.114, 0.035],
          [s * 0.263, j === 2 ? 0.296 : 0.073, 0.035],
          [...path[j], 0.035],
        ],
        0.062,
        0.008,
      )
    const arm = node(g, 'arm' + s, s * 0.35, -0.176, 0.014)
    sweep(
      arm,
      night,
      [
        [0, 0, 0],
        [s * 0.124, -0.156, 0.059],
        [s * 0.111, -0.211, 0.234],
      ],
      0.125,
      0.11,
    )
    claw(arm, s * 0.111, -0.225, 0.235, 0.698, red)
  }
  sweep(
    g,
    red,
    [
      [0, -0.153, -0.124],
      [0, -0.581, -0.286],
      [0, -0.72, -0.668],
      [0, -0.471, -0.92],
    ],
    0.197,
    0.009,
  )
  gem(face, amber, 0, 0.219, 0.411, 0.068, 0.135, 0.035, 0, 0, 0, true)
}
function watcher(g) {
  oval(g, night, 0, 0, 0, 0.573, 0.569, 0.508)
  const eye = node(g, 'face')
  for (let j = 0; j < 3; j++)
    hoop(eye, j === 1 ? bronze : gold, 0, 0, 0.244 + j * 0.089, 0.544 - j * 0.079, 0.054)
  oval(eye, hot, 0, 0, 0.429, 0.345, 0.345, 0.197, 0, 0, 0, true)
  oval(eye, amber, 0, 0, 0.517, 0.209, 0.249, 0.126, 0, 0, 0, true)
  oval(eye, shadow, 0, 0, 0.604, 0.063, 0.183, 0.06)
  oval(eye, bone, 0.071, 0.082, 0.647, 0.047, 0.05, 0.022, 0, 0, 0, true)
  for (let s of sides) {
    const orbit = node(g, 'orbit' + s)
    hoop(orbit, s > 0 ? gold : hot, 0, 0, 0, s > 0 ? 0.905 : 0.744, s > 0 ? 0.038 : 0.015, 0, 0, 0, s < 0)
    for (let j = 0; j < 8; j++) {
      let a = (P * j) / 4
      gem(orbit, s > 0 ? red : gold, sin(a) * 0.901, cos(a) * 0.901, 0, 0.079, 0.217, 0.084, 0, 0, -a)
    }
    const fin = node(g, 'wing' + s, s * 0.471, 0, -0.124)
    for (let j = 0; j < 3; j++) {
      const offset = node(fin, '', s * 0.058, 0.131 - j * 0.157, 0)
      offset.rotation.z = s * (0.59 - j * 0.41)
      plate(
        offset,
        gold,
        [
          [0, 0.055],
          [s * 0.751, 0.114],
          [s * 0.447, -0.039],
          [s * 0.104, -0.089],
        ],
        0,
        0.05,
      )
    }
  }
}
function brute(g) {
  const chest = node(g, 'face', 0, 0.068, 0)
  form(chest, night, [
    [-0.659, 0.32, 0.286],
    [-0.32, 0.616, 0.472],
    [0.23, 0.697, 0.49],
    [0.434, 0.574, 0.415],
    [0.525, 0.244, 0.249],
  ])
  for (let j = -2; j <= 2; j++)
    oval(chest, hot, 0, -0.283 + j * 0.086, 0.466, 0.32 - Math.abs(j) * 0.029, 0.027, 0.05, 0, 0, 0, true)
  oval(chest, bronze, 0, 0.334, 0.217, 0.426, 0.392, 0.419)
  oval(chest, night, 0, 0.297, 0.431, 0.371, 0.302, 0.275)
  eyes(chest, 0.303, 0.664, 0.155, 0.122, amber)
  for (let s of sides) {
    sweep(
      chest,
      bone,
      [
        [s * 0.253, 0.064, 0.533],
        [s * 0.323, 0.132, 0.679],
        [s * 0.36, 0.319, 0.713],
      ],
      0.083,
      0.005,
    )
    form(chest, iron, [
      [0.266, 0.132, 0.131, -0.22, 0.414 * s],
      [0.804, 0.115, 0.118, -0.226, 0.526 * s],
    ])
    hoop(chest, red, s * 0.526, 0.79, -0.223, 0.125, 0.032, H)
    oval(chest, hot, s * 0.526, 0.802, -0.223, 0.107, 0.024, 0.107, 0, 0, 0, true)
    const arm = node(g, 'arm' + s, s * 0.668, 0.258, 0)
    oval(arm, red, 0, 0.031, 0, 0.38, 0.359, 0.388)
    for (let j = -1; j <= 1; j++) oval(arm, gold, 0.157 * j, 0.134, 0.343, 0.048, 0.05, 0.041)
    oval(arm, night, s * 0.094, -0.305, 0, 0.23, 0.362, 0.23)
    const fist = node(arm, '', s * 0.157, -0.522, 0.191)
    form(fist, bronze, [
      [-0.429, 0.236],
      [-0.366, 0.324],
      [0.072, 0.34],
      [0.131, 0.242],
    ])
    for (let y of [-0.319, 0.047]) hoop(fist, iron, 0, y, 0, 0.325, 0.063, H)
    for (let j = -1; j <= 1; j++)
      oval(fist, hot, 0.139 * j, -0.131, 0.313, 0.032, 0.107, 0.029, 0, 0, 0, true)
    oval(g, iron, s * 0.26, -0.642, -0.037, 0.203, 0.31, 0.23)
  }
}
function chain(parent, x, y, z, count, r, c) {
  for (let j = 0; j < count; j++)
    hoop(parent, c, x, y - j * r * 1.47, z, r, r * 0.274, 0, (j % 2) * H).scale.y = 1.23
}
function tollkeeper(g) {
  const bell = node(g, 'face')
  form(
    bell,
    bronze,
    [
      [-0.615, 0.779],
      [-0.473, 0.711],
      [-0.378, 0.606],
      [0.04, 0.483],
      [0.311, 0.433],
      [0.488, 0.337],
      [0.581, 0.136],
    ],
    40,
  )
  for (const [y, r, c] of [
    [-0.59, 0.799, gold],
    [-0.493, 0.734, night],
    [-0.454, 0.714, amber],
    [-0.209, 0.562, gold],
    [0.15, 0.47, night],
    [0.245, 0.45, gold],
    [0.497, 0.32, gold],
  ])
    hoop(bell, c, 0, y, 0, r, 0.032, H, 0, 0, c === amber)
  for (let j = 0; j < 12; j++) {
    const ring = node(bell, '')
    ring.rotation.y = (j * P) / 6
    gem(ring, gold, 0, -0.311, 0.585, 0.048, 0.082, 0.036)
    oval(ring, night, 0, -0.014, 0.501, 0.039, 0.125, 0.038, 0.26)
    oval(ring, amber, 0, -0.014, 0.524, 0.015, 0.081, 0.021, 0.26, 0, 0, true)
  }
  hoop(bell, gold, 0, 0.653, 0, 0.165, 0.044)
  oval(bell, red, 0, -0.686, 0, 0.179, 0.188, 0.179)
  const dial = node(bell, 'dial', 0, 0.047, 0.497)
  oval(dial, shadow, 0, 0, 0, 0.286, 0.286, 0.108)
  hoop(dial, gold, 0, 0, 0.074, 0.271, 0.031)
  for (let j = 0; j < 12; j++) {
    const a = (j * P) / 6
    gem(dial, amber, 0.219 * sin(a), 0.219 * cos(a), 0.104, 0.017, 0.036, 0.015, 0, 0, -a, true)
  }
  sweep(
    dial,
    bone,
    [
      [0.125, 0.124, 0.115],
      [0, 0, 0.121],
      [-0.147, 0.005, 0.113],
    ],
    0.019,
    0.018,
    true,
  )
  for (let s of sides) {
    const arm = node(g, 'arm' + s, s * 0.473, 0.249, -0.063)
    sweep(
      arm,
      gold,
      [
        [0, 0, 0],
        [s * 0.325, 0.113, 0],
        [s * 0.513, 0.078, 0],
      ],
      0.112,
      0.054,
    )
    chain(arm, s * 0.473, 0.016, 0, 5, 0.076, night)
    oval(arm, bronze, s * 0.474, -0.603, 0, 0.236, 0.246, 0.234)
    hoop(arm, amber, s * 0.474, -0.603, 0, 0.239, 0.017, H, 0, 0, true)
  }
}
function warden(g) {
  const ghost = node(g, 'face', 0, 0.5, 0.021)
  oval(ghost, night, 0, 0, 0, 0.279, 0.347, 0.25)
  form(ghost, 0xc2d9cf, [
    [-0.265, 0.091, 0.098, 0.149],
    [-0.132, 0.167, 0.121, 0.167],
    [-0.064, 0.252, 0.156, 0.119],
    [0.135, 0.236, 0.142, 0.136],
    [0.216, 0.111, 0.099, 0.121],
  ])
  eyes(ghost, -0.027, 0.274, 0.123, 0.103, ice)
  for (let j = -2; j <= 2; j++) oval(ghost, shadow, j * 0.047, -0.18, 0.269, 0.012, 0.069, 0.014)
  const halo = node(g, 'halo', 0, 0.419, -0.329)
  hoop(halo, ice, 0, 0, 0, 0.583, 0.019, 0, 0, 0, true)
  for (let j = 0; j < 13; j++) {
    const a = (j - 6) * 0.291
    gem(halo, iron, sin(a) * 0.602, cos(a) * 0.602, 0, 0.087, 0.207, 0.072, 0, 0, -a)
  }
  form(g, night, [
    [-0.475, 0.233, 0.214],
    [-0.284, 0.341, 0.256],
    [0.216, 0.532, 0.312],
    [0.338, 0.286, 0.201],
  ])
  oval(g, ice, 0, -0.068, 0.286, 0.267, 0.267, 0.084, 0, 0, 0, true)
  for (let j = -2; j <= 2; j++)
    sweep(
      g,
      iron,
      [
        [0.105 * j, 0.199, 0.329],
        [0.112 * j, -0.071, 0.392],
        [0.089 * j, -0.321, 0.254],
      ],
      0.029,
    )
  for (let s of sides) {
    const arm = node(g, 'arm' + s, s * 0.58, 0.229, 0)
    oval(arm, iron, 0, 0, 0, 0.273, 0.197, 0.263)
    sweep(
      arm,
      ice,
      [
        [0, 0, 0],
        [s * 0.211, -0.256, 0],
        [s * 0.188, -0.432, 0.196],
      ],
      0.079,
      0.039,
      true,
    )
    hoop(arm, gold, s * 0.188, -0.389, 0.139, 0.144, 0.023, H)
    claw(arm, s * 0.188, -0.512, 0.196, 0.987, iron)
    chain(arm, s * 0.217, -0.446, 0.042, 7, 0.05, gold)
    for (let j = 0; j < 3; j++) {
      const shroud = node(g, 'veil' + s + j, s * (0.055 + 0.112 * j), -0.334, 0)
      sweep(
        shroud,
        j === 1 ? 0x127278 : iron,
        [
          [0, 0, 0],
          [s * 0.031, -0.308, -0.083],
          [s * 0.119, -0.646 + j * 0.057, -0.136],
          [s * 0.127, -0.768 + j * 0.054, -0.258],
        ],
        0.137,
        0.001,
      )
    }
  }
}
function conductor(g) {
  const head = node(g, 'face', 0, 0.501, 0.012)
  form(head, bone, [
    [-0.272, 0.048, 0.069, 0.077],
    [-0.111, 0.152, 0.17],
    [0.139, 0.211, 0.183],
    [0.207, 0.101, 0.113],
  ])
  eyes(head, -0.014, 0.16, 0.088, 0.071, pink)
  for (let j = -1; j <= 1; j++) oval(head, red, j * 0.039, -0.149, 0.144, 0.011, 0.056, 0.021)
  form(head, night, [
    [0.089, 0.229, 0.228],
    [0.153, 0.232, 0.241],
    [0.239, 0.346, 0.326],
    [0.307, 0.308, 0.274],
  ])
  oval(head, shadow, 0, 0.102, 0.127, 0.253, 0.04, 0.22)
  hoop(head, gold, 0, 0.146, 0, 0.236, 0.014, H)
  gem(head, gold, 0, 0.209, 0.282, 0.059, 0.077, 0.02)
  form(g, night, [
    [-0.742, 0.443, 0.249, -0.104],
    [-0.201, 0.216, 0.19],
    [0.119, 0.401, 0.242],
    [0.308, 0.44, 0.209],
    [0.338, 0.166, 0.114],
  ])
  for (let j = 0; j < 5; j++) oval(g, gold, 0, 0.09 - j * 0.109, 0.237 - j * 0.011, 0.027, 0.027, 0.028)
  const halo = node(g, 'halo', 0, 0.086, -0.44)
  for (let r of [0.832, 0.858, 1]) hoop(halo, r === 1 ? pink : gold, 0, 0, 0, r, 0.011, 0, 0, 0, r === 1)
  for (let j = 0; j < 24; j++) {
    const a = (j * P) / 12
    gem(halo, gold, sin(a) * 0.93, cos(a) * 0.93, 0, 0.021, 0.065, 0.025, 0, 0, -a)
  }
  for (let s of sides) {
    plate(
      g,
      red,
      [
        [0, 0.091],
        [s * 0.321, 0.491],
        [s * 0.246, 0.179],
        [s * 0.078, -0.156],
      ],
      0.21,
      0.019,
    )
    const fin = node(g, 'wing' + s, s * 0.402, 0.151, -0.22)
    for (let j = 0; j < 6; j++) {
      const plume = node(fin, '', 0, 0, -j * 0.027)
      plume.rotation.z = s * (0.97 - j * 0.371)
      const length = 0.92 - 0.049 * j
      plate(
        plume,
        j % 2 ? 0x691331 : 0xaf1846,
        [
          [0, 0],
          [s * length, 0.138],
          [s * (length + 0.189), 0.006],
          [s * (length - 0.143), -0.096],
        ],
        0,
        0.049,
      )
      sweep(
        plume,
        j % 2 ? gold : pink,
        [
          [0, 0, 0.05],
          [s * length, 0.117, 0.05],
          [s * (length + 0.163), 0.01, 0.05],
        ],
        0.016,
        0.004,
        j % 2 === 0,
      )
    }
    const arm = node(g, 'arm' + s, s * 0.403, 0.211, 0.041)
    sweep(
      arm,
      night,
      [
        [0, 0, 0],
        [s * 0.161, -0.25, 0],
        [s * 0.319, -0.208, 0.216],
      ],
      0.119,
      0.079,
    )
    oval(arm, gold, 0, 0.017, 0, 0.168, 0.087, 0.188)
    oval(arm, bone, s * 0.326, -0.211, 0.24, 0.086, 0.091, 0.072)
    for (let j = 0; j < 4; j++) {
      const x = s * (0.307 + j * 0.014),
        y = -0.155 - j * 0.036
      sweep(
        arm,
        bone,
        [
          [x, y, 0.249],
          [x + s * 0.062, y, 0.292],
          [x + s * (s < 0 ? 0.15 : 0.05), y - 0.012, 0.339],
          [x + s * (s < 0 ? 0.185 : 0.013), y - 0.023, 0.346],
        ],
        0.026,
        0.014,
      )
    }
    oval(arm, bone, s * 0.283, -0.18, 0.302, 0.042, 0.067, 0.034, 0.45)
    if (s > 0)
      sweep(
        arm,
        pink,
        [
          [0.312, -0.27, 0.265],
          [0.563, 0.346, 0.372],
        ],
        0.029,
        0.008,
        true,
      )
    gem(g, red, s * 0.237, -0.62, -0.198, 0.161, 0.513, 0.122, 0, 0, 0.216 * s)
  }
}
const templates = new Map(),
  builders = [imp, watcher, brute, tollkeeper, warden, conductor]
export function createEnemy(type, stage) {
  const index = type === 'boss' ? 3 + stage : ['imp', 'eye', 'brute'].indexOf(type)
  if (!templates.has(index)) {
    const root = new T.Group(),
      body = node(root, 'body')
    builders[index](body)
    if (index >= 3) {
      const shield = node(root, 'shield')
      for (let r of [1.43, 1.48]) hoop(shield, ice, 0, 0, 0, r, 0.013, 0, 0, 0, true)
    }
    templates.set(index, bake(root))
  }
  const g = templates.get(index).clone(),
    b = {}
  g.traverse((o) => {
    if (o.name) b[o.name] = o
  })
  let strike = 2,
    hit = 2,
    prev,
    hp,
    wind = 0,
    force = 0,
    side = 1
  const ramp = T.MathUtils.smoothstep
  function animate(a, time, dt) {
    const t = time + (a.id || 0) * 1.373
    const melee = index === 0 || index === 2
    const delay = index === 2 ? 0.9 : index === 0 ? 0.55 : 0
    // A melee cast starts the floor warning. Follow through at the end of
    // that warning. Ranged creatures throw immediately as their timer resets.
    if (prev != null && a.cd > prev + 0.36) strike = 0
    prev = a.cd
    strike += dt
    const age = strike - delay
    const attack = ramp(age, -0.084, 0.055) * (1 - ramp(age, 0.075, 0.46))
    const prepare = melee
      ? ramp(strike, 0, 0.32) * (1 - ramp(age, -0.175, -0.052))
      : 1 - ramp(Math.abs(a.cd), 0, 0.45)
    wind += (prepare - wind) * (1 - Math.exp(-dt * 26))
    if (a.hp < hp) {
      hit = 0
      force = Math.min(1, 0.22 + (3 * (hp - a.hp)) / Math.max(1, a.max || hp)) * (index >= 3 ? 0.42 : 1)
      side *= -1
    }
    hp = a.hp
    hit += dt
    const stagger = force * ramp(hit, 0, 0.054) * (1 - ramp(hit, 0.054, 0.34))
    b.body.position.y = 0.045 * sin(t * 3) - attack * 0.088 + 0.14 * wind
    b.body.position.z = (melee ? 0.27 : -0.09) * attack - 0.09 * wind - 0.095 * stagger
    b.body.rotation.set(
      -0.082 + 0.07 * sin(t * 2) + attack * 0.33 - wind * 0.14 - stagger * 0.26,
      side * 0.104 * stagger,
      0.054 * cos(t * 2.14) + side * 0.147 * stagger,
    )
    b.face.rotation.y = 0.118 * sin(t * 2.41) - side * 0.093 * stagger
    b.face.rotation.x = stagger * 0.19 - 0.086 * wind
    if (b.shield) {
      b.shield.visible = a.shield > 0
      b.shield.scale.setScalar(1 + 0.036 * sin(t * 9))
    }
    if (b.halo) b.halo.rotation.z = t * 0.28
    if (b.dial) b.dial.rotation.z = -t * 0.87
    for (let s of sides) {
      const arm = b['arm' + s],
        fin = b['wing' + s],
        orbit = b['orbit' + s]
      if (arm) {
        arm.rotation.x = 0.18 * sin(t * 3 + s) + 1.03 * attack - 0.71 * wind - stagger * 0.21
        arm.rotation.z = s * (0.147 + 0.113 * sin(t * 3 + s) + 0.83 * wind)
      }
      if (fin) {
        fin.rotation.y = s * (0.27 + (index === 0 ? 0.62 * sin(t * 12) : 0.25 * cos(t * 3)))
        fin.rotation.z = s * (0.119 * sin(3 * t) + attack * 0.27 + stagger * 0.17)
      }
      if (orbit) orbit.rotation.set(0.43 * sin(t * 1.36), s * 0.59 * cos(t * 1.31), s * t * 1.13)
      if (index === 4) for (let j = 0; j < 3; j++) b['veil' + s + j].rotation.x = 0.24 * sin(t * 4 + j + s)
    }
  }
  return { g, animate }
}
