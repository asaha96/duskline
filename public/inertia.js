import * as T from './three.module.js'

// Keep angular velocity when an attack, roll or landing interrupts a pose.
// Solve a critically damped spring in the shortest rotation's tangent space.
export function jointMotion(b) {
  const states = Object.values(b)
    .filter((j) => j.isBone)
    .map((bone) => ({
      bone,
      current: bone.quaternion.clone(),
      velocity: new T.Vector3(),
      rate: /Hand/.test(bone.name)
        ? 44
        : /Forearm/.test(bone.name)
          ? 49
          : /Head/.test(bone.name)
            ? 36
            : /Spine/.test(bone.name)
              ? 53
              : 68,
    }))
  let first = true
  const delta = new T.Quaternion(),
    error = new T.Vector3(),
    travel = new T.Vector3()
  return (dt) => {
    const step = Math.min(0.08, dt)
    for (const { bone, current, velocity, rate } of states) {
      if (first) {
        current.copy(bone.quaternion)
        continue
      }
      delta.copy(current).invert().multiply(bone.quaternion)
      error.set(delta.x, delta.y, delta.z)
      const len = error.length()
      if (len > 1e-8)
        error.multiplyScalar(((delta.w < 0 ? -2 : 2) * Math.atan2(len, Math.abs(delta.w))) / len)
      const decay = Math.exp(-step * rate)
      travel
        .copy(error)
        .multiplyScalar(1 - (1 + step * rate) * decay)
        .addScaledVector(velocity, step * decay)
      velocity.multiplyScalar((1 - rate * step) * decay).addScaledVector(error, rate * rate * step * decay)
      const distance = travel.length()
      if (distance > 1e-8) {
        const angle = Math.min(distance, step * 30)
        delta.setFromAxisAngle(travel.multiplyScalar(1 / distance), angle)
        current.multiply(delta).normalize()
      }
      bone.quaternion.copy(current)
    }
    first = false
  }
}

// Ankle path for the part of the run where the sole bears weight. Solve the
// two link chain, blending in and out of the free-flight animation at toe-off.
export function strideContact(b, phase, run, speed, scale) {
  const stride = Math.min(3.94, speed / (Math.max(1.44, Math.min(2.6, speed * 0.228)) * scale))
  for (const s of [-1, 1]) {
    const n = s === 1 ? 'R' : 'L',
      p = (phase + (s === 1 ? 0 : 0.5)) % 1
    const foot = b[n + 'Foot'],
      thigh = b[n + 'Thigh'],
      calf = b[n + 'Calf']
    const weight = run * T.MathUtils.smoothstep(p, 0, 0.083) * (1 - T.MathUtils.smoothstep(p, 0.235, 0.354))
    if (weight < 0.0001) continue
    const forward = (0.158 - p) * stride
    const length = Math.min(0.797, Math.hypot(b.Pelvis.position.y - 0.125, forward))
    const knee = -Math.acos(
      T.MathUtils.clamp((length * length - 0.405 ** 2 - 0.395 ** 2) / (2 * 0.405 * 0.395), -1, 1),
    )
    const hip =
      Math.atan2(forward, b.Pelvis.position.y - 0.125) -
      Math.atan2(0.395 * Math.sin(knee), 0.405 + 0.395 * Math.cos(knee))
    const toe = T.MathUtils.smoothstep(p, 0.178, 0.32)
    thigh.rotation.x += weight * (hip - 0.04 - thigh.rotation.x)
    calf.rotation.x += weight * (knee + 0.092 - calf.rotation.x)
    foot.rotation.x += weight * (-hip - knee - 0.052 - 0.49 * toe - foot.rotation.x)
  }
}
