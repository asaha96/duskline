// Render teammates a few snapshots behind the simulation. Local aim stays immediate.
export function angleDelta(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a))
}
export class Track {
  constructor() {
    this.frames = []
  }
  push(time, state) {
    const q = this.frames,
      last = q.at(-1)
    if (last && time <= last.time) return
    const jump = last && Math.hypot(last.x - state.x, last.y - state.y, last.z - state.z) > 6
    q.push({ ...state, time, jump })
    if (q.length > 12) q.shift()
  }
  sample(time) {
    const q = this.frames
    while (q.length > 2 && q[1].time <= time) q.shift()
    const [a, b] = q
    if (!b || time <= a.time) return a
    if (time >= b.time || b.jump) return time >= b.time ? b : a
    const len = b.time - a.time,
      f = (time - a.time) / len
    const result = { ...(f < 0.5 ? a : b) }
    for (let axis of ['x', 'y', 'z']) {
      const vel = 'v' + axis
      let v = a[axis] + (b[axis] - a[axis]) * f
      if (a[vel] != null && b[vel] != null) {
        // Hermite tangents preserve the launch arc. Clamp corrections at walls.
        const d = b[axis] - a[axis]
        v += f * (1 - f) * ((1 - f) * (a[vel] * len - d) - f * (b[vel] * len - d))
        v = Math.max(Math.min(a[axis], b[axis]) - 0.05, Math.min(Math.max(a[axis], b[axis]) + 0.05, v))
        result[vel] = a[vel] + (b[vel] - a[vel]) * f
      }
      result[axis] = v
    }
    result.yaw = (a.yaw || 0) + angleDelta(a.yaw || 0, b.yaw || 0) * f
    result.pitch = (a.pitch || 0) + ((b.pitch || 0) - (a.pitch || 0)) * f
    return result
  }
}
export class Playback {
  sync(time) {
    this.latest = time
    if (this.t == null || Math.abs(time - this.t) > 0.4) this.t = time - 0.075
  }
  advance(dt) {
    const offset = this.latest - this.t - 0.075
    this.t = Math.min(this.latest, this.t + dt * Math.max(0.85, Math.min(1.15, 1 + offset * 4)))
    return this.t
  }
}

// Predict only the short gap between two snapshots. Exponential correction
// absorbs errors from late input, wall contacts and uneven packet delivery.
export class LocalMotion {
  push(time, state) {
    if (this.time === time) return
    this.state = state
    this.time = time
    this.age = 0
  }
  advance(position, dt) {
    const p = this.state
    const age = Math.min(0.05, this.age)
    const step = Math.min(0.05, this.age + dt) - age
    this.age += dt
    const correct = 1 - Math.exp(-dt * 32)
    for (const axis of ['x', 'y', 'z']) {
      const speed = axis === 'y' && p.ground ? 0 : p['v' + axis] || 0
      position[axis] += (p[axis] + speed * age - position[axis]) * correct + speed * step
    }
  }
}
