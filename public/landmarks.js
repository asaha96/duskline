// Architecture uses the same batched solids as the floor, outside the movement bounds.
export function landmarks(d, { box, rod, beam, ring, orb, cone, rand }) {
  const iron = 0x182334,
    brass = 0xcc8141,
    ivory = 0xffda8c,
    ember = 0xff651f
  const { sin, cos, PI } = Math
  if (d === 1) {
    // A suspension crossing, lighthouse and stacked cargo vessels.
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const x = 42 * s,
          z = -78 + k * 4
        box(0xb24a32, x, 17, z, 3, 60, 2)
        for (const h of [18, 32, 41]) box(0xb24a32, x, h, -78, 3, 2, 10)
        beam([x, 44, z], [s * 90, 9, z], 0.3, iron)
        for (let i = 0; i < 20; i++) {
          const f = i / 20,
            X = s * 42 * f,
            y = 18 + 26 * f * f
          beam([X, y, z], [X + s * 2.1, 18 + 26 * ((i + 1) / 20) ** 2, z], 0.43, iron)
          beam([X, 12, z], [X, y, z], 0.11, iron)
        }
      }
      box(iron, 74 * s, 2, 0, 16, 10, 96)
      for (let i = -5; i <= 5; i++)
        for (let j = 0; j < (i % 3 ? 2 : 3); j++)
          box([0xa4482a, 0x286171, 0x8a9283][(i + 6 + j) % 3], 74 * s, 8.6 + j * 3.4, i * 8, 11, 3.3, 7.8)
    }
    box(iron, 0, 11, -78, 196, 2, 10)
    box(ivory, 0, 12, -73, 190, 0.22, 0.24, 0, 0, 0, true)
    for (let i = 0; i < 6; i++) rod(i % 2 ? 0xdb6143 : 0xffedc2, 25, i * 4 + 1, -62, 8 - i * 0.55, 4)
    rod(iron, 25, 23, -62, 7, 1)
    rod(ivory, 25, 25, -62, 4, 3, true)
    cone(iron, 25, 28, -62, 7, 3)
  } else if (d === 2) {
    // Mountain terraces and a procession of vermilion gates.
    for (let j = 0; j < 54; j++) {
      const a = 2.4 * j,
        r = 95 + rand() * 45,
        h = 28 + rand() * 70
      cone(j % 2 ? 0x354256 : 0x413348, r * cos(a), h * 0.5 - 16, r * sin(a), 45 + rand() * 45, h)
    }
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = k * (62 + i * 12),
          w = 16 + i * 3,
          y = 18 + i * 4
        for (const s of [-1, 1]) {
          rod(0xb83423, w * s, y / 2, z, 2.4, y)
          rod(iron, w * s, 2, z, 2.9, 4)
          box(iron, w * s, y, z, 5, 1, 5)
          for (let j = 0; j < 3; j++) {
            const x = s * (w + j * 2)
            beam([x, y + 2 + 0.07 * j * j, z], [x + 2 * s, y + 2 + 0.07 * (j + 1) ** 2, z], 1.3, iron)
          }
          orb(0xffae49, s * (w - 3), y - 6, z, 1.8, 2.9, true)
        }
        box(0xc83727, 0, y - 3, z, w * 2 + 8, 1.3, 2)
        box(iron, 0, y + 2, z, w * 2, 1.4, 3)
        box(brass, 0, y, z, 3.3, 5, 1.2)
      }
    for (const s of [-1, 1])
      for (let j = -2; j <= 2; j++) {
        const x = 67 * s,
          z = 27 * j
        for (let n = 0; n < 5; n++) {
          const w = 23 - 3 * n
          box(0x8a362c, x, 5 + n * 6, z, w - 5, 7, w - 5)
          box(0xffbf6e, x, 5 + n * 6, z, w - 4, 1.4, w - 4, 0, 0, 0, true)
          cone(iron, x, 9 + n * 6, z, w * 1.5, 5)
        }
        rod(brass, x, 39, z, 0.49, 15)
      }
  } else if (d === 3) {
    // Furnace above the basalt. Two molten falls spill down the back wall.
    for (const s of [-1, 1]) {
      for (let j = -3; j <= 3; j++) {
        const h = 15 + rand() * 30,
          x = 68 * s,
          z = j * 19
        rod(iron, x, h / 2 - 6, z, 15, h + 12)
        for (let i = 0; i < 3; i++) rod(ember, x, h - i * 3, z, 15.3, 0.72, true)
      }
      rod(iron, 26 * s, 11, -66, 20, 58)
      for (let j = 0; j < 9; j++)
        box(j % 3 ? ember : ivory, s * 26 + j * 0.86 - 3, 14, -56, 1, 30 + rand() * 3, 1.6, 0, 0, 0, true)
      beam([26 * s, 36, -66], [0, 52, -65], 2, iron)
    }
    orb(ember, 0, 27, -67, 27, 27, true)
    for (let j = 0; j < 4; j++) ring(j % 2 ? iron : ivory, 0, 27, -65, 15 + j * 2, 0)
  } else if (d === 4) {
    // Rib vault over the departure platforms and an astronomical station clock.
    for (let j = -3; j <= 3; j++)
      for (let i = 0; i < 24; i++) {
        const point = (n) => [64 * cos((n * PI) / 24), 54 * sin((n * PI) / 24), j * 19]
        beam(point(i), point(i + 1), 1.25, iron)
        if (j % 2)
          beam(
            point(i).map((x, k) => (k === 1 ? x - 0.9 : x)),
            point(i + 1).map((x, k) => (k === 1 ? x - 0.9 : x)),
            0.13,
            0x72f3ff,
            true,
          )
      }
    for (const s of [-1, 1]) {
      for (let j = -4; j <= 4; j++) {
        box(iron, s * 61, 7, j * 14, 6, 17, 13.8)
        for (let i = -2; i <= 2; i++) box(ivory, s * 57.88, 8, j * 14 + i * 2.6, 0.38, 3, 1.8, 0, 0, 0, true)
      }
      const z = 65 * s
      for (const r of [16, 19, 19.7]) ring(0xffd177, 0, 24, z, r, 0)
      for (let j = 0; j < 60; j++) {
        const a = (j * PI) / 30
        box(ivory, 17 * sin(a), 24 + 17 * cos(a), z, 0.32, j % 5 ? 0.9 : 2.7, 0.36, 0, 0, -a, true)
      }
      beam([0, 24, z], [9, 32, z], 0.6, ivory, true)
      beam([0, 24, z], [-7, 28, z], 1, ivory, true)
    }
  }
}
