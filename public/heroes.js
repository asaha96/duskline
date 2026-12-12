import * as T from './three.module.js'
import { node, oval, gem, hoop, form, sweep, plate, bake } from './sculpt.js'
const coal = 0x141629,
  leather = 0x6a352a,
  edge = 0x363d56,
  brass = 0xe59c3d,
  silk = 0xffe3be,
  black = 0x080918,
  copper = 0xc35a2c,
  scarlet = 0xdf2421,
  aqua = 0x6efff5,
  rose = 0xff2961,
  lilac = 0xbd74ff,
  cloth = [0x20283a, 0x007a80, 0xc2471e, 0x47226f, 0xe69d13, 0x24233b],
  accent = [scarlet, aqua, 0xffac19, lilac, 0x1ce4dd, rose],
  skin = [black, 0x904733, coal, 0xe9b4a5, coal, 0xae674e]
const sides = [-1, 1],
  P = Math.PI,
  H = P / 2,
  { sin, cos } = Math
function goggles(g, s, y, z, m, r, c) {
  oval(g, leather, s * m, y, z, r * 1.22, r * 1.2, 0.043)
  hoop(g, brass, s * m, y, z - 0.042, r, 0.014)
  oval(g, c, s * m, y, z - 0.044, r * 0.87, r * 0.87, 0.022, 0, 0, 0, true)
  oval(g, 0xffffff, s * m - 0.014, y + 0.018, z - 0.066, 0.012, 0.009, 0.006, 0, 0, 0, true)
}
function face(g, h) {
  const tone = skin[h],
    hair = h === 3 ? 0xe1d7eb : 0x201525
  form(g, tone, [
    [-0.185, 0.054, 0.065, -0.044],
    [-0.14, 0.109, 0.114, -0.028],
    [-0.06, 0.145, 0.155, -0.012],
    [0.037, 0.158, 0.17],
    [0.12, 0.145, 0.15],
    [0.185, 0.093, 0.112],
    [0.2, 0.03, 0.048],
  ])
  if (h === 2) {
    form(
      g,
      cloth[h],
      [
        [-0.22, 0.205, 0.205],
        [-0.19, 0.245, 0.235],
        [0.095, 0.235, 0.23],
        [0.135, 0.198, 0.205],
      ],
      32,
    )
    form(g, coal, [
      [0.085, 0.25, 0.241],
      [0.1, 0.263, 0.25],
      [0.16, 0.26, 0.25],
      [0.18, 0.248, 0.23],
    ])
    oval(g, coal, 0, 0.157, 0, 0.239, 0.124, 0.22)
    for (let j = 0; j < 24; j++) {
      let t = (j * P) / 12
      sweep(
        g,
        edge,
        [
          [sin(t) * 0.251, 0.106, cos(t) * 0.245],
          [sin(t) * 0.25, 0.174, cos(t) * 0.236],
          [sin(t) * 0.19, 0.23, cos(t) * 0.179],
        ],
        0.01,
        0.005,
      )
    }
    goggles(g, 0, -0.033, -0.23, 0, 0.102, 0xffbb37)
    for (let s of sides) {
      oval(g, leather, 0.231 * s, -0.025, 0, 0.063, 0.124, 0.108)
      oval(g, brass, 0.258 * s, -0.025, 0, 0.042, 0.086, 0.082)
    }
    for (let j = -2; j <= 2; j++) oval(g, black, j * 0.046, -0.156, 0.221, 0.015, 0.036, 0.012)
    return
  }
  if (h === 0) {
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
    for (let s of sides)
      oval(g, 0xffae32, 0.063 * s, -0.021, -0.167, 0.044, 0.012, 0.009, 0, -s * 0.28, s * 0.23, true)
    for (let j = 0; j < 3; j++)
      oval(
        g,
        j === 1 ? 0xad171d : scarlet,
        0,
        -0.159 + j * 0.04,
        0,
        0.189,
        0.064,
        0.204,
        0,
        0,
        0.12 * j - 0.1,
      )
    return
  }
  if (h === 4) {
    // Folded hood with the opening built into the front rim.
    form(g, cloth[h], [
      [-0.254, 0.24, 0.211, 0.087],
      [-0.161, 0.236, 0.226, 0.05],
      [0.023, 0.232, 0.251, 0.025],
      [0.16, 0.203, 0.224, 0.015],
      [0.233, 0.139, 0.17, 0.008],
      [0.257, 0.046, 0.068, 0],
    ])
    oval(g, black, 0, -0.04, -0.141, 0.19, 0.218, 0.137)
    for (let s of sides) {
      sweep(
        g,
        0xffc930,
        [
          [0, 0.177, -0.208],
          [s * 0.146, 0.115, -0.223],
          [s * 0.201, -0.031, -0.177],
          [s * 0.165, -0.21, -0.112],
        ],
        0.029,
        0.022,
      )
      goggles(g, s, 0.002, -0.256, 0.083, 0.063, aqua)
      sweep(
        g,
        0xa96712,
        [
          [s * 0.183, -0.164, 0.19],
          [s * 0.16, 0.096, 0.196],
          [s * 0.086, 0.225, 0.108],
        ],
        0.008,
      )
    }
    oval(g, leather, 0, -0.112, -0.264, 0.068, 0.062, 0.034)
    for (let j = -1; j <= 1; j++) oval(g, coal, j * 0.027, -0.111, -0.296, 0.006, 0.032, 0.006)
    return
  }
  for (let s of sides) {
    oval(g, tone, s * 0.15, -0.035, 0, 0.032, 0.049, 0.028)
    oval(g, black, s * 0.068, -0.014, -0.157, 0.051, 0.021, 0.009, 0, -s * 0.28, s * 0.16)
    oval(
      g,
      h === 1 ? 0xffe2aa : accent[h],
      s * 0.069,
      -0.015,
      -0.165,
      0.028,
      0.01,
      0.009,
      0,
      0,
      s * 0.13,
      true,
    )
    if (h === 1) oval(g, black, s * 0.067, -0.015, -0.173, 0.008, 0.011, 0.005)
    sweep(
      g,
      hair,
      [
        [s * 0.024, 0.016, -0.18],
        [s * 0.091, 0.038, -0.155],
        [s * 0.129, 0.029, -0.124],
      ],
      0.012,
      0.005,
    )
    if (h !== 5) hoop(g, brass, s * 0.17, -0.109, -0.002, 0.049, 0.008, 0, s * 0.43)
  }
  oval(g, tone, 0, -0.054, -0.169, 0.026, 0.041, 0.025)
  sweep(
    g,
    h === 3 ? 0x660f39 : 0x521527,
    [
      [-0.047, -0.1, -0.144],
      [0, -0.107, -0.159],
      [0.048, -0.095, -0.146],
    ],
    0.008,
    0.006,
  )
  oval(g, hair, 0, 0.117, 0.055, 0.189, 0.155, 0.191)
  if (h === 1) {
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4,
        r = 0.158 + 0.04 * sin(j * 3)
      oval(g, hair, r * cos(a), 0.24 + 0.102 * cos(j * 1.38), 0.163 + r * sin(a), 0.11, 0.12, 0.111)
    }
    for (let s of sides) goggles(g, s, 0.123, -0.145, 0.088, 0.069, 0x16bfb8)
    sweep(
      g,
      brass,
      [
        [-0.19, 0.11, 0],
        [0, 0.235, 0.04],
        [0.19, 0.11, 0],
      ],
      0.012,
    )
  } else if (h === 3) {
    oval(g, hair, 0, 0.013, 0.12, 0.209, 0.203, 0.141)
    for (let s of sides)
      for (let j = 0; j < 6; j++) {
        const z = -0.12 + j * 0.054
        sweep(
          g,
          j % 2 ? hair : 0xc0b4da,
          [
            [s * 0.05, 0.204, z * 0.46],
            [s * 0.166, 0.135, z],
            [s * 0.19, -0.014, z - 0.015],
            [s * 0.182, -0.112, z + 0.032],
            [s * 0.24, -0.146, z + 0.052],
          ],
          0.05,
          0.022,
        )
      }
    for (let j = 0; j < 3; j++)
      sweep(
        g,
        hair,
        [
          [0.114, 0.155 + j * 0.025, -0.09],
          [0.02, 0.143 + j * 0.031, -0.18],
          [-0.135, 0.062 + j * 0.034, -0.141],
          [-0.151, -0.048, -0.089],
        ],
        0.043,
        0.018,
      )
    gem(g, lilac, 0, 0.064, -0.17, 0.018, 0.033, 0.009, 0, 0, 0, true)
  } else {
    for (let s of sides) {
      sweep(
        g,
        0xab1429,
        [
          [s * 0.129, 0.062, -0.105],
          [s * 0.18, 0.155, -0.112],
          [s * 0.187, 0.302, -0.058],
        ],
        0.048,
        0.002,
      )
      sweep(
        g,
        hair,
        [
          [s * 0.079, 0.21, -0.092],
          [s * 0.163, 0.112, 0.015],
          [s * 0.183, -0.091, 0.053],
          [s * 0.198, -0.24, 0.2],
        ],
        0.057,
        0.009,
      )
      sweep(
        g,
        silk,
        [
          [s * 0.104, -0.145, -0.141],
          [s * 0.082, -0.056, -0.197],
        ],
        0.019,
        0.002,
      )
    }
    oval(g, hair, 0, 0.245, 0.127, 0.123, 0.111, 0.108)
    hoop(g, brass, 0, 0.189, 0.12, 0.085, 0.014, H)
    oval(g, coal, 0, -0.121, -0.087, 0.148, 0.098, 0.119)
    for (let j = -2; j <= 2; j++) oval(g, brass, 0.033 * j, -0.127, -0.194, 0.007, 0.039, 0.009)
  }
}
function outfit(t, h) {
  const c = cloth[h]
  if (h === 2) {
    form(t, c, [
      [0.04, 0.236, 0.21],
      [0.19, 0.39, 0.269],
      [0.459, 0.455, 0.322],
      [0.563, 0.382, 0.276],
      [0.617, 0.253, 0.194],
    ])
    for (let s of sides) {
      form(
        t,
        edge,
        [
          [0.278, 0.062, 0.062, 0.233, s * 0.368],
          [0.71, 0.064, 0.064, 0.233, s * 0.368],
          [0.72, 0.082, 0.082, 0.233, s * 0.368],
          [0.76, 0.083, 0.083, 0.233, s * 0.368],
        ],
        16,
      )
      oval(t, black, s * 0.368, 0.758, 0.233, 0.062, 0.009, 0.062)
      for (let j = 0; j < 3; j++) hoop(t, brass, s * 0.368, 0.35 + j * 0.092, 0.233, 0.07, 0.014, H)
    }
    for (let s of sides) {
      oval(t, coal, 0, 0.34, s * 0.302, 0.207, 0.207, 0.054)
      hoop(t, brass, 0, 0.34, s * 0.354, 0.16, 0.023)
      oval(t, 0xffaf35, 0, 0.34, s * 0.365, 0.121, 0.122, 0.021, 0, 0, 0, true)
      for (let j = -1; j <= 1; j++) oval(t, coal, 0.073 * j, 0.34, s * 0.387, 0.012, 0.127, 0.011)
    }
    return
  }
  if (h === 0) {
    for (let s of sides) {
      plate(
        t,
        edge,
        [
          [s * 0.04, 0.23],
          [s * 0.142, 0.601],
          [s * 0.354, 0.545],
          [s * 0.226, 0.457],
          [s * 0.262, 0.424],
        ],
        -0.187,
      )
      sweep(
        t,
        brass,
        [
          [s * 0.041, 0.239, -0.211],
          [s * 0.256, 0.423, -0.213],
          [s * 0.231, 0.459, -0.213],
        ],
        0.008,
      )
    }
    sweep(
      t,
      leather,
      [
        [0.239, 0.562, 0.055],
        [0.197, 0.483, 0.165],
        [0, 0.277, 0.184],
        [-0.18, 0.066, 0.117],
      ],
      0.063,
      0.047,
    )
    for (let j = 0; j < 6; j++) {
      let x = 0.165 - 0.055 * j,
        y = 0.452 - 0.058 * j
      sweep(
        t,
        brass,
        [
          [x - 0.043, y + 0.034, 0.22],
          [x + 0.038, y - 0.041, 0.22],
        ],
        0.018,
      )
      oval(t, silk, x - 0.043, y + 0.034, 0.22, 0.018, 0.018, 0.018)
    }
  }
  if (h === 1) {
    for (let j = 0; j < 4; j++) oval(t, brass, 0, 0.149 + j * 0.093, -0.159 - j * 0.009, 0.014, 0.014, 0.014)
    for (let s of sides) {
      sweep(
        t,
        0x482923,
        [
          [s * 0.169, 0.535, 0.071],
          [s * 0.224, 0.398, -0.136],
          [s * 0.142, 0.133, -0.113],
        ],
        0.026,
      )
      for (let j = 0; j < 3; j++)
        sweep(
          t,
          brass,
          [
            [s * 0.077, 0.367 - j * 0.021, -0.186],
            [s * (0.162 - j * 0.013), 0.409 - j * 0.031, -0.172],
          ],
          0.007,
        )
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
      for (let j = 0; j < 3; j++)
        sweep(
          t,
          0xbaa1d1,
          [
            [s * 0.032, 0.121 + j * 0.039, -0.151],
            [s * 0.122, 0.167 + j * 0.038, -0.148],
            [s * 0.214, 0.298 + j * 0.033, -0.115],
          ],
          0.006,
        )
      const collar = plate(
        t,
        0x331a54,
        [
          [s * 0.06, 0.47],
          [s * 0.28, 0.38],
          [s * 0.41, 0.846],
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
          [s * 0.395, 0.823, 0.191],
          [s * 0.143, 0.68, 0.145],
        ],
        0.009,
      )
    }
    hoop(t, brass, 0, 0.41, -0.201, 0.073, 0.013)
    gem(t, lilac, 0, 0.414, -0.209, 0.042, 0.069, 0.033, 0, 0, 0, true)
  }
  if (h === 4) {
    for (let s of sides) {
      for (let d of [-1, 1])
        sweep(
          t,
          leather,
          [
            [s * 0.236, 0.561, 0.018],
            [s * 0.184, 0.434, 0.167 * d],
            [s * 0.126, 0.144, 0.151 * d],
            [s * 0.172, 0.043, 0.107 * d],
          ],
          0.035,
        )
      hoop(t, brass, s * 0.152, 0.304, 0.178, 0.046, 0.009)
    }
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
    for (let s of sides) {
      sweep(
        t,
        0x711736,
        [
          [s * 0.246, 0.542, -0.022],
          [s * 0.191, 0.403, -0.151],
          [-s * 0.08, 0.079, -0.121],
        ],
        0.051,
      )
      sweep(
        t,
        brass,
        [
          [s * 0.222, 0.549, -0.091],
          [s * 0.143, 0.406, -0.193],
          [-s * 0.104, 0.096, -0.152],
        ],
        0.008,
      )
    }
    hoop(t, brass, 0, 0.361, 0.178, 0.097, 0.008)
    gem(t, rose, 0, 0.361, 0.18, 0.04, 0.073, 0.018, 0, 0, 0, true)
  }
  for (let j = 0; j < 3; j++) {
    const wrap =
      h === 0
        ? [0x98152a, scarlet, 0xf43c21][j]
        : h === 1
          ? silk
          : h === 3
            ? 0x291442
            : h === 4
              ? 0xffb109
              : 0x891733
    oval(
      t,
      wrap,
      0,
      0.53 + j * 0.052,
      0.003,
      0.299 - j * 0.031,
      0.082,
      0.238 - j * 0.009,
      0.05,
      -0.1,
      j * 0.08 - 0.064,
    )
  }
}
function hero(h) {
  const g = new T.Group(),
    root = node(g, 'hips', 0, 1, 0),
    t = node(root, 'chest'),
    head = node(t, 'head', 0, 0.803, -0.014)
  const c = cloth[h],
    big = h === 2,
    slim = h === 1 || h === 3 || h === 4,
    suit = h === 4 ? 0x133244 : c
  const width = slim ? 0.88 : 1
  oval(root, coal, 0, 0.015, 0, big ? 0.301 : 0.227, 0.169, 0.162)
  form(t, suit, [
    [-0.035, 0.208 * width, 0.148],
    [0.09, 0.196 * width, 0.132],
    [0.201, 0.206 * width, 0.149],
    [0.36, 0.286 * width, 0.183],
    [0.45, 0.315 * width, 0.183],
    [0.505, 0.298 * width, 0.149],
    [0.557, 0.189, 0.133],
    [0.59, 0.099, 0.098],
  ])
  form(t, skin[h], [
    [0.526, 0.102],
    [0.723, 0.086],
  ])
  const belt = big ? 0.294 : 0.213
  form(root, leather, [
    [-0.009, belt, 0.164],
    [0.067, belt, 0.16],
  ])
  for (let s of sides) {
    oval(root, brass, 0, 0.026, 0.162 * s, 0.065, 0.044, 0.013)
    oval(root, leather, belt * s, 0.003, 0.052, 0.065, 0.095, 0.081)
    gem(root, brass, belt * s, 0.005, 0.135, 0.014, 0.018, 0.01)
  }
  face(head, h)
  outfit(t, h)
  for (let s of sides) {
    const hip = node(root, 'thigh' + s, (big ? 0.18 : 0.127) * s, -0.016, 0)
    const knee = node(hip, 'shin' + s, 0, -0.43, 0),
      foot = node(knee, 'foot' + s, 0, -0.434, 0)
    const pants = h === 1 ? 0x413142 : h === 3 ? 0x281938 : h === 2 ? edge : coal
    form(hip, pants, [
      [-0.43, 0.082, 0.084],
      [-0.382, 0.094, 0.108],
      [-0.289, 0.106, 0.117, 0.003],
      [-0.11, 0.131, 0.144, 0.015],
      [-0.028, 0.127, 0.134],
      [0.027, 0.109, 0.113],
    ])
    form(hip, h === 3 ? brass : leather, [
      [-0.251, 0.114, 0.125],
      [-0.205, 0.119, 0.133],
    ])
    oval(knee, big ? c : edge, 0, -0.016, -0.028, 0.098, 0.109, 0.103)
    form(knee, h === 1 ? leather : h === 4 ? 0x183948 : coal, [
      [-0.445, 0.076, 0.088],
      [-0.337, 0.069, 0.075],
      [-0.163, 0.103, 0.114, 0.022],
      [-0.09, 0.109, 0.11, 0.014],
      [0, 0.081, 0.084],
    ])
    for (let y of [-0.352, -0.116])
      form(knee, y === -0.116 ? brass : edge, [
        [y, 0.111, 0.12, 0.012],
        [y + 0.025, 0.113, 0.122, 0.012],
      ])
    oval(foot, coal, 0, -0.034, -0.051, 0.105, 0.088, 0.171)
    oval(foot, black, 0, -0.087, -0.057, 0.109, 0.035, 0.176)
    oval(foot, h === 4 ? c : edge, 0, -0.04, -0.145, 0.102, 0.064, 0.104)
    if (big) {
      hip.scale.x = hip.scale.z = 1.33
      oval(knee, c, 0, -0.218, 0, 0.136, 0.194, 0.122)
    }
    const arm = node(t, 'arm' + s, (big ? 0.462 : slim ? 0.275 : 0.316) * s, 0.443, 0)
    const elbow = node(arm, 'fore' + s, 0, -0.315, 0),
      hand = node(elbow, 'hand' + s, 0, -0.305, 0)
    const shoulder = big ? 0.226 : slim ? 0.111 : 0.137
    oval(arm, h === 4 ? c : suit, 0, -0.042, 0, shoulder, shoulder * 1.15, shoulder * 1.14)
    form(arm, big ? edge : suit, [
      [-0.344, 0.077, 0.073],
      [-0.251, 0.087, 0.094],
      [-0.125, 0.105, 0.108],
      [-0.03, 0.1, 0.109],
    ])
    oval(elbow, coal, 0, 0, 0, 0.088, 0.082, 0.089)
    const bracer = big ? c : h === 0 ? leather : h === 4 ? brass : h === 1 ? c : edge
    form(elbow, bracer, [
      [-0.323, 0.067],
      [-0.236, 0.087],
      [-0.105, 0.099],
      [-0.054, 0.089],
      [0, 0.072],
    ])
    for (let y of [-0.272, -0.101]) hoop(elbow, brass, 0, y, 0, y === -0.101 ? 0.1 : 0.085, 0.012, H)
    oval(hand, coal, 0, -0.059, 0, 0.073, 0.105, 0.078)
    oval(hand, leather, -s * 0.064, -0.066, -0.014, 0.027, 0.052, 0.034)
    for (let j = -1; j <= 2; j++) oval(hand, edge, 0, -0.129, j * 0.033 - 0.017, 0.051, 0.045, 0.021)
    if (big) {
      oval(arm, coal, 0, -0.095, 0, 0.241, 0.115, 0.254)
      hoop(arm, brass, 0, -0.082, 0, 0.248, 0.027, H)
      elbow.scale.x = elbow.scale.z = 1.95
    } else {
      hoop(arm, brass, 0, -0.17, 0, 0.107, 0.012, H)
      if (h === 0 || h === 5 || h === 3) {
        const tail = node(root, 'coat' + s, s * 0.096, 0.049, 0.069)
        const bottom = h === 3 ? -0.912 : -0.694
        form(
          tail,
          h === 3 ? 0x4a1c76 : h === 0 ? 0x1e2538 : 0x661127,
          [
            [bottom, 0.179, 0.058, 0.304, 0.105 * s],
            [bottom + 0.13, 0.175, 0.079, 0.273, 0.086 * s],
            [-0.248, 0.143, 0.108, 0.154, 0.033 * s],
            [-0.05, 0.128, 0.078, 0.092],
          ],
          18,
        )
        sweep(
          tail,
          h === 3 ? lilac : brass,
          [
            [s * 0.128, -0.132, 0.168],
            [s * 0.209, -0.368, 0.251],
            [s * 0.245, bottom + 0.019, 0.334],
          ],
          0.008,
        )
      }
      if ([0, 4, 5].includes(h)) {
        node(t, 'silk' + s, -0.123, 0.571, 0.169)
      }
    }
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
      oval(hand, lilac, 0, -0.218, -0.025, 0.064, 0.064, 0.064, 0, 0, 0, true)
      hoop(hand, brass, 0, -0.218, -0.025, 0.104, 0.008, 0, 1)
    }
  }
  return bake(g)
}
// A continuous cloth strip per tail. A traveling wave follows the curved spine.
// Vary the curvature and flutter with the hero's horizontal speed.
function ribbon(parent, h, side) {
  const rows = 24,
    len = side === 1 ? 0.91 : 1.17
  const cloth = new T.PlaneGeometry(1, 1, 2, rows)
  const mat = new T.MeshPhongMaterial({
    color: h === 4 ? 0xffad09 : h === 0 ? scarlet : 0x97132b,
    side: T.DoubleSide,
  })
  const sash = new T.Mesh(cloth, mat)
  sash.frustumCulled = false
  parent.add(sash)
  const attr = cloth.attributes.position
  return (t, speed) => {
    const wind = Math.min(1, speed / 22)
    let x = 0,
      y = 0,
      z = 0
    for (let j = 0; j <= rows; j++) {
      const f = j / rows
      const angle = 0.26 * sin(t * (5 + wind * 3) - f * 6 + side * 0.72) + f * (0.46 - 0.38 * wind)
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
export function createHero(h) {
  if (!library.has(h)) library.set(h, hero(h))
  const g = library.get(h).clone(),
    b = {}
  g.traverse((o) => {
    if (o.name) b[o.name] = o
  })
  const ribbons = {}
  for (const s of sides) if (b['silk' + s]) ribbons[s] = ribbon(b['silk' + s], h, s)
  let phase = 0,
    prior = 0,
    landing = 0,
    kick = 0,
    tilt = 0,
    down = 0,
    takeoff = 0,
    run = 0,
    slide = 0,
    pull = 0,
    prevY = 0,
    aim = 0,
    swipe = 0,
    sign = 1
  function animate(a, t, dt, display = false) {
    const speed = Math.hypot(a.vx, a.vz),
      amount = Math.min(1, speed / 9)
    const smooth = (x, y, k = 13) => x + (y - x) * (1 - Math.exp(-k * dt))
    if (prior !== a.shots) {
      kick = 1
      swipe = 1
      sign *= -1
      prior = a.shots
    }
    const holding = h === 3 || h === 5
    if (a.ground && prevY < -5) landing = Math.min(-prevY / 26, 1)
    prevY = a.vy
    landing *= Math.exp(-dt * 11)
    down = smooth(down, a.hp <= 0 ? 1 : 0, 8)
    slide = smooth(slide, a.sliding ? 1 : 0)
    takeoff = smooth(takeoff, a.ground ? 0 : 1)
    run = smooth(run, amount * (a.ground && !a.sliding ? 1 : 0))
    pull = smooth(pull, a.rope ? 1 : 0)
    aim = smooth(aim, display && !kick ? 0 : !display || kick > 0.06 ? 1 : 0)
    kick *= Math.exp(-dt * 18)
    swipe = Math.max(0, swipe - dt * 3.4)
    phase += dt * (h === 2 ? 9 : 12) * Math.min(1.5, 0.51 + speed / 20)
    const forward = (a.vx * sin(a.yaw) - a.vz * cos(a.yaw)) / Math.max(1, speed)
    const side = (a.vx * cos(a.yaw) + a.vz * sin(a.yaw)) / Math.max(1, speed)
    const brace = a.buff.guard || a.buff.parry,
      hover = h === 1 && a.buff.hover
    tilt = smooth(tilt, -side * 0.17 * amount - (a.buff.dash ? 0.16 : 0))
    const bounce = run * 0.046 * cos(phase * 2),
      breath = sin(t * 2.9) * 0.013
    b.hips.position.y = 1.013 + breath + bounce - run * 0.066 - slide * 0.41 - down * 0.778 - landing * 0.2
    b.hips.rotation.set(
      -0.12 * run * forward - slide * 0.17 - down * 1.42,
      run * 0.105 * cos(phase),
      tilt + pull * 0.28,
    )
    const slash = h === 5 ? sin(swipe * P) * sign : 0
    b.chest.rotation.set(
      -0.03 - 0.17 * run - 0.26 * slide - 0.35 * landing + 0.14 * kick + 0.22 * pull,
      -0.26 * aim - 0.12 * cos(phase) * run + slash * 0.69,
      tilt * 0.36,
    )
    b.head.rotation.set(
      0.08 * run + 0.43 * a.pitch + breath,
      -b.chest.rotation.y * 0.76 + sin(t * 1.72) * 0.044,
      -tilt * 0.48,
    )
    for (const s of sides) {
      const stride = s * sin(phase),
        lift = Math.max(0, -s * cos(phase))
      const hip = b['thigh' + s],
        knee = b['shin' + s],
        foot = b['foot' + s]
      hip.rotation.set(
        0.129 +
          run * (stride * 0.75 * forward + 0.24 + lift * 0.18) +
          takeoff * (0.46 + s * 0.43) +
          slide * (s === 1 ? 1.42 : 0.52) +
          landing * 0.43,
        0,
        s * 0.116 + run * stride * 0.45 * side,
      )
      knee.rotation.x =
        -0.258 -
        run * (0.16 + lift * 0.95) -
        takeoff * (0.75 + 0.15 * s) -
        slide * (s === 1 ? -0.12 : 1.62) -
        landing * 0.88
      foot.rotation.x = -(hip.rotation.x + knee.rotation.x) * 0.62 - takeoff * 0.42
      let arm = b['arm' + s],
        fore = b['fore' + s],
        hand = b['hand' + s]
      let pose = s === 1 ? (holding ? 0.62 : 1.02) : 0.17
      let bend = s === 1 ? (holding ? 0.83 : 0.54) : 0.67
      if (h === 4) {
        pose = 0.9
        bend = 0.63
      }
      if (h === 2) {
        pose = 0.55
        bend = 0.81
      }
      if (h === 3) {
        pose = 0.38 + 0.46 * kick
        bend = 1.06
      }
      if (s === -1 && pull) {
        pose += pull * 1.94
        bend -= pull * 0.42
      }
      if (brace) {
        pose = 0.75
        bend = 1.67
      }
      arm.rotation.x =
        0.09 +
        aim * pose +
        (!display ? a.pitch * 0.62 : 0) * (s === 1 ? 1 : 0.3) -
        stride * run * (s === -1 ? 0.56 : 0.085) +
        kick * 0.22
      arm.rotation.z =
        s * (0.188 + (h === 2 ? 0.165 : 0) + takeoff * 0.31 + (h === 3 ? 0.4 : 0)) +
        (s === 1 ? slash * 1.18 : 0)
      arm.rotation.y = (s === 1 ? 0.26 * aim : 0) + slash * 0.52
      fore.rotation.x = 0.268 + aim * (bend - 0.268) + kick * 0.13
      hand.rotation.x = holding ? -0.37 : -kick * 0.11
      if (b['coat' + s])
        b['coat' + s].rotation.set(
          -0.096 - speed * 0.012 - 0.12 * stride * run,
          0.1 * s,
          s * (0.05 + 0.045 * sin(t * 5 + s)),
        )
      if (b['flame' + s])
        b['flame' + s].scale.y = (hover ? 1.96 : 0.21 + 0.54 * takeoff) * (1 + 0.21 * sin(42 * t + s))
      if (b['silk' + s]) {
        b['silk' + s].rotation.set(
          0.38 - s * 0.18 - Math.min(0.43, speed * 0.022),
          -0.77 + 0.18 * s + 0.008 * speed,
          0.28 * s,
        )
        ribbons[s](t, speed)
      }
    }
  }
  return {
    g,
    animate,
    hand: b['hand-1'],
    dispose() {
      for (const s of sides)
        if (b['silk' + s]) {
          const sash = b['silk' + s].children[0]
          sash.geometry.dispose()
          sash.material.dispose()
        }
    },
  }
}
