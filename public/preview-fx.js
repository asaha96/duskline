import * as T from './three.module.js'
import { heroes } from './data.js'

// Each cast draws from one reusable set of ribbons, in camera-facing world space.
// Keep the effect attached to the same animated hand as the live character.
export function previewFX(scene) {
  const points = new Float32Array(12 * 36 * 6 * 3)
  const attr = new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry().setAttribute('position', attr)
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const ribbons = new T.Mesh(geo, mat)
  ribbons.frustumCulled = false
  scene.add(ribbons)
  const hand = new T.Vector3()
  const { sin, cos, PI } = Math
  let count
  function strip(path, width) {
    let a, b
    for (let i = 0; i <= 36; i++) {
      const u = i / 36,
        [x, y, z] = path(u)
      const w = width * (0.14 + 0.86 * sin(PI * u))
      const c = [x - w, y + w, z],
        d = [x + w, y - w, z]
      if (i) for (const pt of [a, b, c, b, d, c]) attr.setXYZ(count++, ...pt)
      a = c
      b = d
    }
  }
  return (actor, h, k, t) => {
    const end = k === 0 ? 0.5 : h === 3 && k === 3 ? 2.84 : 1.7
    ribbons.visible = t >= 0 && t < end
    if (!ribbons.visible) return
    count = 0
    const { x, y } = actor.g.position
    actor.lead.getWorldPosition(hand)
    mat.color.set(h === 4 && k === 1 ? 0x66ffeb : heroes[h].color)
    mat.opacity = Math.min(1, t * 12, (end - t) * 4)
    const pulse = (t * 1.7) % 1
    const ring = (r, height, tilt, phase = 0) =>
      strip((u) => {
        const a = phase + 2 * PI * u
        return [x + r * cos(a), y + height + r * sin(a) * sin(tilt), r * sin(a) * cos(tilt)]
      }, 0.024)
    if (h === 4 && k === 1) {
      const extent = Math.min(1, t * 7)
      strip(
        (u) => [hand.x - 1.15 * u * extent, hand.y + u * extent * 3 - 0.15 * sin(u * PI), hand.z - u * 0.44],
        0.015,
      )
    } else if ((h === 0 || h === 1) && k === 3) {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + Math.floor(t * 4) * 0.7
        strip(
          (u) => [x + cos(a) * 1.04 + (h === 1 ? 0.062 * sin(u * 42 + 17 * t + i) : 0), u * 3.5, sin(a)],
          0.021,
        )
      }
      ring(0.34 + pulse, 0.07, 0)
    } else if (h === 3 && (k === 1 || k === 3)) {
      for (let i = 0; i < 6; i++)
        strip((u) => {
          const a = (i * PI) / 3 + 3 * t + u * 3.9,
            r = 0.31 + 0.91 * u
          return [x + r * cos(a), y + 0.18 + u * 1.3 + 0.21 * sin(t * 5 + u * 3), r * sin(a)]
        }, 0.018)
    } else if (h === 5 && k !== 2) {
      for (let i = 0; i < (k === 3 ? 5 : 1); i++)
        strip((u) => {
          const a = PI * (u * 1.28 - 0.16) + t * 6 + i * 1.7
          return [x + 1.15 * cos(a), y + 0.92 + 0.59 * sin(a + i * 2.3), sin(a)]
        }, 0.047)
    } else if (k === 0 || (h === 0 && k === 1)) {
      for (let i = -2; i <= 2; i++)
        strip((u) => {
          const d = (u * 0.68 + pulse) * 1.25
          return [hand.x - d, hand.y + d * i * (k === 1 ? 0.21 : 0.046), hand.z + 0.4 * d]
        }, 0.012)
    } else if ((h === 2 || h === 5) && k === 2) {
      for (let i = 0; i < 4; i++) ring(0.92, 1, 0.53 + i * 0.62, t * 3)
    } else if ((h === 1 && k === 2) || (h === 2 && k === 3) || (h === 4 && k === 2)) {
      const landing = h === 1 ? 0 : h === 2 ? 0.97 : 0.4
      if (t >= landing)
        for (let i = 0; i < 3; i++) ring(0.27 + i * 0.18 + (((t - landing) * 1.8) % 1), 0.08 + i * 0.068, 0)
    } else {
      for (let i = 0; i < 8; i++)
        strip(
          (u) => [x + u * 1.29 + 0.16 * sin(t * 12 + i), y + 0.24 + i * 0.18 - 0.21 * u, 0.48 * sin(i * 2)],
          0.014,
        )
    }
    geo.setDrawRange(0, count)
    attr.needsUpdate = true
  }
}
