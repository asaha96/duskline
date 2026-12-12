import { strideContact } from './inertia.js'
import { eyePaint } from './portrait.js'
import { performanceLayer } from './choreography.js'
import * as T from './three.module.js'
import { node, oval, gem, hoop, form, sweep, plate, bake } from './sculpt.js'
const coal = 0x161823,
  leather = 0x492b28,
  edge = 0x303143,
  brass = 0xbb8447,
  silk = 0xffe3be,
  black = 0x080918,
  scarlet = 0xdf2421,
  aqua = 0x6efff5,
  rose = 0xff2961,
  lilac = 0xbd74ff,
  cloth = [0x20283a, 0x007a80, 0xc2471e, 0x47226f, 0xe69d13, 0x24233b],
  accent = [scarlet, aqua, 0xffac19, lilac, 0x1ce4dd, rose]
const sides = [-1, 1],
  P = Math.PI,
  H = P / 2,
  { sin, cos } = Math
import { human, locomotion } from './human.js'
function outfit(t, h) {
  if (h === 1) {
    for (let s of sides) {
      const jet = node(t, 'jet' + s, s * 0.142, 0.317, 0.232)
      form(jet, leather, [
        [-0.273, 0.109],
        [-0.187, 0.083],
        [-0.125, 0.107],
        [0.171, 0.107],
        [0.239, 0.076],
        [0.269, 0.019],
      ])
      for (let y of [-0.255, -0.136, 0.052, 0.149]) hoop(jet, brass, 0, y, 0, 0.109, 0.015, H)
      for (let j = -1; j <= 1; j++)
        oval(jet, aqua, 0.049 * j, -0.039, 0.098, 0.011, 0.067, 0.009, 0, 0, 0, true)
      const fire = node(jet, 'flame' + s, 0, -0.263, 0)
      form(
        fire,
        aqua,
        [
          [-0.35, 0.003],
          [-0.089, 0.065],
          [0, 0.073],
        ],
        18,
        true,
      )
    }
  }
  if (h === 3) {
    for (let s of sides) {
      sweep(
        t,
        brass,
        [
          [s * 0.119, 0.629, -0.049],
          [s * 0.087, 0.55, -0.146],
          [0, 0.521, -0.202],
        ],
        0.005,
      )
      const collar = plate(
        t,
        0x331a54,
        [
          [s * 0.06, 0.47],
          [s * 0.28, 0.38],
          [s * 0.348, 0.79],
          [s * 0.142, 0.684],
        ],
        0.055,
        0.071,
      )
      collar.rotation.y = -s * 0.21
      sweep(
        t,
        brass,
        [
          [s * 0.29, 0.406, 0.144],
          [s * 0.34, 0.78, 0.191],
          [s * 0.143, 0.68, 0.145],
        ],
        0.009,
      )
    }
    hoop(t, brass, 0, 0.475, -0.202, 0.046, 0.006)
    gem(t, lilac, 0, 0.475, -0.202, 0.03, 0.044, 0.019, 0, 0, 0, true)
  }
  if (h === 4) {
    oval(t, coal, 0, 0.346, 0.162, 0.153, 0.166, 0.068)
    hoop(t, brass, 0, 0.346, 0.218, 0.118, 0.014)
    gem(t, aqua, 0, 0.346, 0.225, 0.056, 0.1, 0.023, 0, 0, 0, true)
  }
  if (h === 5) {
    for (let j = -3; j <= 3; j++)
      sweep(
        t,
        0x756582,
        [
          [j * 0.05, 0.07, 0.114 - 0.002 * j * j],
          [j * 0.066, 0.364, 0.174 - 0.004 * j * j],
          [j * 0.068, 0.54, 0.132 - 0.003 * j * j],
        ],
        0.004,
      )
    hoop(t, brass, 0, 0.361, 0.178, 0.097, 0.008)
    gem(t, rose, 0, 0.361, 0.18, 0.04, 0.073, 0.018, 0, 0, 0, true)
  }
  if (h === 2) {
    for (const side of [-1, 1]) {
      const patch = node(t, 'patch' + side, 0, 0.39, side * 0.184)
      patch.rotation.y = side < 0 ? P : 0
      plate(
        patch,
        coal,
        [
          [-0.16, -0.066],
          [0.16, -0.066],
          [0.16, 0.066],
          [-0.16, 0.066],
        ],
        0,
        0.012,
        false,
        0.005,
      )
      for (let j = -1; j <= 1; j++)
        plate(
          patch,
          brass,
          [
            [j * 0.056 - 0.026, -0.04],
            [j * 0.056 + 0.008, -0.04],
            [j * 0.056 + 0.026, 0.04],
            [j * 0.056 - 0.008, 0.04],
          ],
          0.014,
          0.002,
          false,
          0.002,
        )
    }
  }
}
function hat(g) {
  const hat = node(g, 'fedora', 0, 0.062, 0)
  hat.rotation.z = -0.097
  hat.rotation.x = -0.08
  form(
    hat,
    coal,
    [
      [-0.02, 0.19, 0.22],
      [-0.014, 0.414, 0.394],
      [0, 0.446, 0.405],
      [0.018, 0.426, 0.396],
      [0.04, 0.226, 0.227],
      [0.076, 0.218, 0.216],
      [0.197, 0.195, 0.195],
      [0.216, 0.172, 0.171],
      [0.218, 0.151, 0.145],
      [0.194, 0.123, 0.124],
    ],
    44,
  )
  form(hat, leather, [
    [0.034, 0.229, 0.23],
    [0.096, 0.22, 0.219],
  ])
  hoop(hat, brass, 0, 0.033, 0, 0.229, 0.006, H)
  const pin = node(hat, 'ace', 0.177, 0.112, 0.139)
  pin.rotation.y = 0.86
  pin.rotation.z = -0.29
  plate(
    pin,
    brass,
    [
      [-0.042, -0.059],
      [0.043, -0.059],
      [0.043, 0.061],
      [-0.042, 0.061],
    ],
    0,
  )
  gem(pin, black, 0, 0, 0.029, 0.026, 0.038, 0.008)
}
function ribbon(parent, h, side) {
  const rows = 24,
    len = side === 1 ? 0.63 : 0.85
  const cloth = new T.PlaneGeometry(1, 1, 2, rows)
  const mat = new T.MeshPhongMaterial({
    color: h === 4 ? 0xffad09 : h === 0 ? scarlet : 0x97132b,
    side: T.DoubleSide,
  })
  const sash = new T.Mesh(cloth, mat)
  sash.frustumCulled = false
  parent.add(sash)
  const attr = cloth.attributes.position
  return (t, speed, standWind) => {
    const wind = Math.min(1, speed / 22 + 0.39 * standWind)
    let x = 0,
      y = 0,
      z = 0
    for (let j = 0; j <= rows; j++) {
      const f = j / rows
      const angle =
        0.92 * (1 - wind) + 0.19 * sin(t * (5 + wind * 3) - f * 6 + side * 0.72) + f * (0.46 - 0.38 * wind)
      const curl = 0.26 * cos(t * 4 - f * 5) + 0.27 * side
      if (j > 0) {
        x += 0.008 * sin(t * 3 - f * 4)
        y -= (sin(angle) * len) / rows
        z += (cos(angle) * len) / rows
      }
      for (let col = -1; col <= 1; col++) {
        let w = (h === 0 ? 0.085 : 0.057) * (1 - 0.35 * f) * col
        attr.setXYZ(
          j * 3 + col + 1,
          x + w * sin(curl) + (col === 0 ? 0.011 : 0),
          y + w * cos(curl),
          z - (col === 0 ? 0.067 : 0) * Math.pow(f, 15),
        )
      }
    }
    attr.needsUpdate = true
    cloth.computeVertexNormals()
  }
}
const library = new Map()
// For the selection stage, each set of shoulder and elbow angles describes a
// relaxed pose. During play the same joints are driven by locomotion and aim.
const poseAngles = [
  [
    [0.015, 0.15, 0.41, 0.21],
    [0.26, 0.26, 1.54, 0.02],
  ],
  [
    [-0.13, 0.55, 0.74, 0.25],
    [0.06, 0.155, 0.28, 0.06],
  ],
  [
    [0.25, 0.27, 1.28, 0.22],
    [0.42, 0.29, 1.44, 0.22],
  ],
  [
    [0.04, 0.36, 0.56, -0.13],
    [0.22, 0.5, 1.53, -0.21],
  ],
  [
    [-0.28, 0.22, 0.46, 0.15],
    [0.36, 0.19, 1.11, 0.03],
  ],
  [
    [-0.02, 0.28, 0.52, 0.14],
    [-0.23, 0.27, 0.27, 0.03],
  ],
]
// Accessories are attached in bind space. No geometry substitutes for the body.
function costume(h, slim) {
  const pieces = {}
  function part(bone, x = 0, y = 0, z = 0) {
    const item = (pieces[bone] = new T.Group())
    item.position.set(x, y, z)
    return item
  }
  const light = accent[h],
    metal = h === 3 ? 0xf1c97d : h === 5 ? 0xc2a6ab : brass
  const t = part('Spine2', 0, slim ? -0.322 : -0.334, slim ? 0.009 : -0.02)
  t.scale.set(slim ? 0.645 : h === 2 ? 0.72 : 0.763, slim ? 0.754 : 0.816, slim ? 0.736 : 0.818)
  outfit(t, h)
  if ([0, 5].includes(h)) {
    const neck = part('Neck', 0, -0.052, slim ? -0.033 : -0.012)
    for (let i = 0; i < 5; i++) {
      const shade = new T.Color(h === 0 ? 0x9e1720 : 0x761228).multiplyScalar(0.77 + 0.09 * i)
      const band = node(neck, 'fold' + i, 0, 0.013 * i, 0)
      band.rotation.z = 0.094 * sin(i * 1.55)
      band.rotation.x = -0.12 + 0.03 * i
      const w = (slim ? 0.127 : 0.15) - i * 0.008
      form(
        band,
        shade,
        [
          [-0.022, w - 0.016, w * 0.91],
          [-0.009, w, w * 1.02],
          [0.004, w + 0.003, w * 1.03],
          [0.018, w - 0.005, w * 0.95],
        ],
        36,
      )
    }
  }
  if (h === 0) {
    const crown = part('Head', 0, 0.102, 0)
    crown.scale.set(0.55, 0.57, 0.597)
    hat(crown)
    for (const s of sides) {
      const flap = plate(
        t,
        0x493029,
        [
          [s * 0.023, 0.23],
          [s * 0.125, 0.585],
          [s * 0.271, 0.55],
          [s * 0.205, 0.458],
          [s * 0.245, 0.425],
        ],
        -0.195,
        0.03,
        false,
        0.007,
      )
      flap.rotation.y = -s * 0.12
      sweep(
        t,
        brass,
        [
          [s * 0.033, 0.25, -0.192],
          [s * 0.238, 0.43, -0.168],
          [s * 0.204, 0.454, -0.173],
        ],
        0.006,
      )
      for (let j = 0; j < 3; j++) oval(t, brass, s * 0.103, 0.14 + j * 0.052, -0.151, 0.012, 0.012, 0.008)
    }
  }
  const belt = part('Pelvis', 0, 0.065, slim ? 0.013 : 0)
  if ([0, 1, 4].includes(h)) belt.position.y -= 0.012
  belt.rotation.z = 0.103
  const w = slim ? 0.169 : 0.187
  {
    form(belt, leather, [
      [-0.041, w, 0.131],
      [0.02, w, 0.129],
    ])
    for (const d of [-1, 1]) {
      oval(belt, metal, 0, -0.01, d * 0.127, 0.047, 0.037, 0.012)
      gem(belt, coal, 0, -0.01, d * 0.14, 0.034, 0.031, 0.01)
      gem(belt, light, 0, -0.01, d * 0.15, 0.014, 0.021, 0.01, 0, 0, 0, true)
    }
    for (let j = 0; j < 18; j++) {
      const a = (j * P) / 9
      if (j % 9)
        oval(
          belt,
          j % 3 === 0 ? metal : edge,
          Math.sin(a) * w,
          -0.009,
          0.118 * cos(a),
          0.015,
          0.034,
          0.01,
          0,
          a,
        )
    }
  }
  for (const s of sides) {
    if (h === 1 || h === 4) {
      const strap = h === 1 ? 0x533026 : 0x213244
      sweep(
        t,
        strap,
        [
          [s * 0.17, 0.028, -0.144],
          [s * 0.191, 0.31, -0.187],
          [s * 0.211, 0.5, -0.133],
          [s * 0.174, 0.609, 0.01],
          [s * 0.18, 0.38, 0.184],
        ],
        0.023,
      )
      hoop(t, brass, s * 0.189, 0.29, -0.209, 0.03, 0.006)
    }
    if (h === 2) {
      const guard = part((s === 1 ? 'R' : 'L') + 'UpperArm')
      form(
        guard,
        edge,
        [
          [-0.055, 0.115, 0.123],
          [-0.039, 0.127, 0.139],
          [0.042, 0.121, 0.134],
          [0.089, 0.083, 0.108],
          [0.093, 0.042, 0.064],
        ],
        16,
      )
      hoop(guard, brass, 0, -0.032, 0, 0.135, 0.008, H)
      gem(guard, light, 0, 0.002, -0.136, 0.032, 0.036, 0.01, 0, 0, 0, true)
    }
    const limb = s === 1 ? 'R' : 'L'
    const cuff = part(limb + 'Forearm')
    const gauntlet = node(cuff, 'bracer')
    gauntlet.quaternion.setFromUnitVectors(
      new T.Vector3(0, -1, 0),
      new T.Vector3(s * 0.014, -0.25, -0.066).normalize(),
    )
    const r = h === 2 ? 0.084 : 0.065
    form(gauntlet, h === 0 ? leather : edge, [
      [-0.246, r * 0.85],
      [-0.218, r],
      [-0.106, r * 1.1],
      [-0.084, r * 1.15],
    ])
    for (let j = 0; j < 3; j++)
      hoop(
        gauntlet,
        j === 1 ? light : metal,
        0,
        -0.115 - 0.047 * j,
        0,
        r * (1.13 - j * 0.06),
        0.003,
        H,
        0,
        0,
        j === 1,
      )
    if ([3, 5].includes(h)) {
      const tail = node(belt, 'coat' + s, 0.07 * s, 0.028, 0.064)
      tail.scale.set(0.59, 0.73, 0.53)
      const end = h === 3 ? -0.9 : -0.684
      form(tail, h === 5 ? 0x681731 : cloth[h], [
        [end, 0.169, 0.037, 0.313, 0.135 * s],
        [end + 0.14, 0.174, 0.058, 0.277, 0.102 * s],
        [-0.29, 0.158, 0.069, 0.159, 0.04 * s],
        [-0.055, 0.13, 0.058, 0.081],
      ])
      sweep(
        tail,
        metal,
        [
          [s * 0.124, -0.105, 0.12],
          [s * 0.214, -0.36, 0.249],
          [s * 0.262, end + 0.025, 0.335],
        ],
        0.007,
      )
    }
    if ([0, 5].includes(h)) node(t, 'silk' + s, -0.07 + s * 0.045, 0.594, 0.172)
    const hand = part(limb + 'Hand')
    hand.scale.setScalar(0.53)
    hand.rotation.z = 0
    hand.rotation.x = 0.05
    if ((s === 1 && [0, 1].includes(h)) || h === 4) {
      const focus = node(hand, 'focus', 0.011, -0.09, 0)
      if (h === 4) focus.scale.set(0.89, 0.52, 0.89)
      form(
        focus,
        coal,
        [
          [-0.46, 0.074],
          [-0.445, 0.086],
          [-0.35, 0.079],
          [-0.282, 0.093],
          [-0.052, 0.093],
          [0.046, 0.065],
        ],
        14,
      )
      for (let k of [-0.44, -0.306, -0.261, -0.059]) hoop(focus, brass, 0, k, 0, 0.088, 0.012, H)
      for (let k = 0; k < 5; k++)
        oval(
          focus,
          accent[h],
          sin(k * 1.257) * 0.089,
          -0.176,
          cos(k * 1.257) * 0.089,
          0.009,
          0.075,
          0.008,
          0,
          0,
          0,
          true,
        )
    }
    if (h === 5 && s === 1) {
      sweep(
        hand,
        rose,
        [
          [0, -0.112, -0.046],
          [0, -0.175, -0.459],
          [0.021, -0.196, -0.86],
          [0.037, -0.166, -1.14],
        ],
        0.044,
        0.002,
        true,
      )
      sweep(
        hand,
        silk,
        [
          [0, -0.112, -0.046],
          [0, -0.175, -0.459],
          [0.021, -0.196, -0.86],
          [0.037, -0.166, -1.14],
        ],
        0.018,
        0.001,
        true,
      )
      hoop(hand, brass, 0, -0.121, -0.113, 0.109, 0.017)
    }
    if (h === 3) {
      oval(hand, lilac, 0, -0.36, -0.086, 0.064, 0.064, 0.064, 0, 0, 0, true)
      hoop(hand, brass, 0, -0.36, -0.086, 0.104, 0.008, 0, 1)
    }
  }
  for (const part of Object.values(pieces)) bake(part)
  return pieces
}
export function createHero(h) {
  const g = new T.Group()
  const { root, b, slim, dispose } = human(h, h === 4 ? 0xe0950d : cloth[h], accent[h])
  if (!library.has(h)) library.set(h, costume(h, slim))
  for (const [bone, item] of Object.entries(library.get(h))) b[bone].add(item.clone())
  const ribbons = {}
  root.traverse((o) => {
    if (o.name) b[o.name] = o
  })
  for (const s of sides) if (b['silk' + s]) ribbons[s] = ribbon(b['silk' + s], h, s)
  g.add(root)
  g.scale.setScalar([1.125, 1.195, 1.242, 1.19, 1.088, 1.17][h])
  const gaze = new T.Vector2(),
    eyes = eyePaint(h, gaze)
  for (const s of sides) b['sclera' + s].material = eyes
  const actions = performanceLayer(h, b, g, accent[h])
  const capture = locomotion(b, slim),
    pose = new T.Quaternion(),
    euler = new T.Euler()
  let stand = 0,
    wasAir = false,
    landed = 1,
    fall = 0,
    impact = 0,
    direction = 1,
    cadence = 1,
    pace = 0,
    lean = 0,
    vertical = 0,
    lastSpeed = 0,
    turn = 0,
    phase = 0,
    run = 0,
    air = 0,
    slide = 0,
    down = 0,
    pull = 0,
    aim = 0,
    side = 0,
    stride = 1
  function animate(a, t, dt, display = false) {
    const smooth = (x, y, k = 13) => x + (y - x) * (1 - Math.exp(-dt * k))
    const speed = Math.hypot(a.vx, a.vz)
    stand = smooth(stand, display && a.showPose ? 1 : 0, 7)
    if (wasAir && a.ground && !a.swim) {
      landed = 0
      impact = Math.min(1, 0.31 + fall * 0.039)
    }
    wasAir = !a.ground && !a.swim
    fall = Math.max(0, -a.vy || 0)
    landed += dt
    const landing = impact * (landed / 0.082) * Math.exp(1 - landed / 0.082)
    pace = smooth(pace, speed, 19)
    lean = smooth(lean, T.MathUtils.clamp((pace - lastSpeed) / Math.max(0.001, dt * 49), -1, 1), 10)
    lastSpeed = pace
    vertical = smooth(vertical, T.MathUtils.clamp((a.vy || 0) / 15, -1, 1), 16)
    run = smooth(run, a.ground && !a.swim && !a.sliding ? Math.min(1, pace / 6.5) : 0, 16)
    air = smooth(air, a.ground || a.swim ? 0 : 1)
    pull = smooth(pull, a.rope ? 1 : 0)
    slide = smooth(slide, a.sliding ? 1 : 0)
    down = smooth(down, a.hp > 0 ? 0 : 1, a.hp > 0 ? 10 : 3.85)
    aim = smooth(aim, display ? 0 : 1)
    side = smooth(side, (a.vx * cos(a.yaw) + a.vz * sin(a.yaw)) / Math.max(1, speed))
    stride = smooth(stride, (a.vx * sin(a.yaw) - a.vz * cos(a.yaw)) / Math.max(1, speed))
    if (Math.abs(stride) > 0.39) direction = Math.sign(stride)
    cadence = smooth(cadence, direction, 16)
    phase = (phase + dt * Math.min(2.6, pace * (h === 2 ? 0.209 : h === 4 ? 0.247 : 0.228)) * cadence + 1) % 1
    const y = capture(t, phase, run)
    const blink = 1 - 0.97 * Math.exp(-Math.pow((((t + h * 0.53) % 3.71) - 1.82) * 22, 2))
    // Gaze leads the slow head turn. Most of the movement happens between fixations.
    const glance = Math.tanh(8 * (sin(t * 1.21 + h) + 0.37 * cos(t * 3.15)))
    gaze.x = smooth(gaze.x, stand * (0.00105 * glance - 0.00065) + side * 0.0012, 28)
    gaze.y = smooth(gaze.y, 0.00042 * cos(t * 2.17) + 0.0017 * (a.pitch || 0), 24)
    b.lashes.morphTargetInfluences[0] = 1 - blink
    for (const s of sides) {
      for (const mesh of [
        b['sclera' + s],
        b['rim' + s],
        b['lash' + s],
        b['lid' + s + ':1'],
        b['lid' + s + ':-1'],
      ])
        mesh.morphTargetInfluences[0] = 1 - blink
      b['brow' + s].position.y = 0.0012 * sin(t * 2.3 + s)
    }
    turn = smooth(turn, Math.atan2(side * direction, Math.abs(stride) + 0.24) * run * 0.83, 10)
    b.Pelvis.position.y = y - 0.49 * slide - 0.46 * down - 0.056 * landing
    strideContact(b, phase, run * (1 - slide) * (1 - down), pace, g.scale.y)
    b.Pelvis.rotateY(-turn)
    b.Spine.rotateX(-0.19 * lean - (0.08 * run * pace) / Math.max(10, pace))
    b.Head.rotateX(0.133 * lean)
    b.Spine2.rotateY(-0.18 * side * air)
    b.Head.rotateY(0.16 * side * air)
    b.Spine.rotateY(turn * 0.52)
    b.Spine2.rotateY(turn * 0.48)
    b.Spine.rotateX(-0.42 * down + 0.28 * slide - 0.19 * landing)
    b.Spine.rotateZ(-side * run * 0.16)
    b.Head.rotateX(-(a.pitch || 0) * 0.55 - 0.26 * down)
    b.Head.rotateY(0.084 * Math.sin(t * 1.57 + h) * (1 - aim) + 0.27 * stand)
    b.Head.rotateZ(0.035 * stand * sin(t * 1.34 + h))
    b.Head.rotateX(-0.053 * stand + 0.031 * sin(t * 1.7) * stand)
    function layer(bone, weight, x, y, z) {
      pose.setFromEuler(euler.set(x, y, z, 'YXZ'))
      bone.quaternion.slerp(pose, Math.min(1, weight))
    }
    for (const s of sides) {
      const name = s === 1 ? 'R' : 'L',
        leg = b[name + 'Thigh'],
        knee = b[name + 'Calf'],
        arm = b[name + 'UpperArm'],
        elbow = b[name + 'Forearm']
      const special = slide + down + air
      layer(leg, special, 0.38 + 0.4 * air * s + slide * (s === 1 ? 0.96 : -0.45) + down * 0.28, 0, s * 0.102)
      layer(knee, special, -0.75 - air * 0.24 * s + slide * (s === 1 ? 0.56 : -1.13) - down * 0.95, 0, 0)
      layer(b[name + 'Foot'], special, -0.41 * air, 0, 0)
      const flight = air * (1 - pull) * (1 - down)
      leg.rotateX(flight * (s * (0.25 + 0.27 * vertical) - 0.13))
      knee.rotateX(flight * (-0.32 - 0.28 * vertical + 0.21 * s))
      arm.rotateZ(flight * s * (0.85 - 0.52 * vertical))
      arm.rotateX(flight * (s * 0.65 - 0.4))
      b[name + 'Foot'].rotateX(flight * (0.18 - 0.24 * vertical))
      leg.rotateZ(side * run * 0.235 * cos(phase * 2 * P) * s)
      knee.rotateX(-landing * 0.46)
      leg.rotateX(landing * 0.23)
      const raised = s === 1 ? 1 : [2, 3, 4].includes(h) ? 0.77 : 0
      const hook = s === -1 ? pull : 0
      const weight = aim * raised * (0.59 - 0.54 * run) * (1 - 0.61 * air) + hook
      layer(arm, weight, 0.91 + (a.pitch || 0) * 0.74 + hook * 1.4, -s * 0.13, s * (0.114 + 0.21 * hook))
      layer(elbow, weight, 0.31, -s * 0.11, -s * 0.08)
      if (stand > 0.001) {
        const [x, z, bend, yaw] = poseAngles[h][s === 1 ? 1 : 0]
        const breath = 0.033 * sin(t * 2.23 + s)
        layer(arm, stand, x + breath, s * yaw, s * (z + 0.4 * breath))
        layer(elbow, stand, bend + breath, 0, -s * 0.099)
      }
      if (b['coat' + s]) b['coat' + s].rotation.x = -0.05 - speed * 0.018 + 0.052 * sin(t * 4 + s)
      if (b['flame' + s])
        b['flame' + s].scale.y = (a.buff?.hover ? 2 : 0.21 + air * 0.4) * (1 + 0.15 * sin(42 * t + s))
      if (ribbons[s]) {
        b['silk' + s].rotation.set(
          0.29 - 0.18 * s - Math.min(0.43, speed * 0.022),
          -0.48 + 0.33 * s - 0.39 * stand,
          0.28 * s,
        )
        ribbons[s](t, speed, stand)
      }
    }
    if (down > 0.001) {
      const sag = down * down
      b.Spine.rotateZ(-0.27 * sag)
      b.Spine2.rotateX(-0.48 * sag)
      b.Head.rotateX(-0.36 * sag)
      layer(b.RThigh, down, 1.26, 0.16, 0.32)
      layer(b.RCalf, down, -1.49, 0, 0)
      layer(b.LThigh, down, -0.19, 0.17, -0.35)
      layer(b.LCalf, down, -1.62, 0, 0)
      layer(b.RUpperArm, down, 0.66, -0.15, 0.31)
      layer(b.LUpperArm, down, 0.21, 0.12, -0.38)
    }
    actions.animate(a, t, dt, layer, { side, run, air, landing, speed, pull, down, stand, slide })
  }
  return {
    g,
    hand: b.LHand,
    lead: b.RHand,
    animate,
    dispose() {
      eyes.dispose()
      actions.dispose()
      dispose()
      for (const s of sides)
        if (ribbons[s]) {
          const strip = b['silk' + s].children[0]
          strip.geometry.dispose()
          strip.material.dispose()
        }
    },
  }
}
