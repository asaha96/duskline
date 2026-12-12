import * as T from './three.module.js'
import { angleDelta } from './motion.js'
const { PI, sin, cos, exp, min, max } = Math
const smooth = T.MathUtils.smoothstep
const clamp = (x) => max(-1, min(1, x))
function pulse(t, rise, hold, end) {
  return smooth(t, 0, rise) * (1 - smooth(t, hold, end))
}
// Track the moving edge in character space, so teleporting or changing the
// gallery camera cannot draw a streak across the room. Time drives the fade.
function edgeTrail(g, color) {
  const count = 28,
    geo = new T.PlaneGeometry(1, 1, 1, count - 1)
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) }, gain: { value: 0 } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 coords;
      void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coords;
      uniform vec3 tint;
      uniform float gain;
      void main(){
        float u=coords.x;
        float edge=exp(-620.*(u-.93)*(u-.93));
        gl_FragColor=vec4(mix(tint,vec3(1.),edge*.82),gain*coords.y*coords.y*(.47*u*u+.68*edge));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.visible = false
  mesh.frustumCulled = false
  g.add(mesh)
  const history = Array.from({ length: count }, () => ({ a: new T.Vector3(), b: new T.Vector3(), age: 1 }))
  const local = new T.Matrix4()
  return {
    draw(joint, strength, dt, blade) {
      if (strength < 0.003) {
        mesh.visible = false
        return
      }
      joint.updateWorldMatrix(true, false)
      local.copy(g.matrixWorld).invert().multiply(joint.matrixWorld)
      const head = history.pop()
      if (!mesh.visible) for (const p of history) p.age = 1
      mesh.visible = true
      head.a.set(0, -0.018, blade ? -0.067 : 0.015).applyMatrix4(local)
      head.b.set(0, blade ? -0.088 : -0.215, blade ? -0.603 : -0.12).applyMatrix4(local)
      for (const p of history) p.age += dt
      head.age = 0
      history.unshift(head)
      const { position, uv } = geo.attributes
      for (let j = 0; j < count; j++) {
        const p = history[j]
        if (p.age > 0.22) {
          geo.setDrawRange(0, max(0, j - 1) * 6)
          break
        }
        for (const k of [0, 1]) {
          const v = k ? p.b : p.a
          position.setXYZ(2 * j + k, v.x, v.y, v.z)
          uv.setY(2 * j + k, 1 - p.age / 0.22)
        }
        if (j === count - 1) geo.setDrawRange(0, (count - 1) * 6)
      }
      position.needsUpdate = uv.needsUpdate = true
      mat.uniforms.gain.value = strength
    },
    dispose() {
      geo.dispose()
      mat.dispose()
    },
  }
}
export function performanceLayer(h, b, g, color) {
  const left = edgeTrail(g, color),
    right = edgeTrail(g, color),
    foot = edgeTrail(g, color)
  const tracked = Object.values(b)
    .filter((j) => j.isBone)
    .map((j) => [j, j.quaternion.clone()])
  let first = true,
    effort = 0,
    shift = 0
  const sole = new T.Matrix4(),
    shin = new T.Matrix4()
  // The boot sole extends further toward the toe. Test both ends of its
  // footprint in rig space after blending, independent of camera and scale.
  function contact(s) {
    const leg = b[s + 'Thigh'],
      calf = b[s + 'Calf'],
      foot = b[s + 'Foot']
    leg.updateMatrix()
    calf.updateMatrix()
    foot.updateMatrix()
    shin.multiplyMatrices(b.Pelvis.matrix, leg.matrix).multiply(calf.matrix)
    const m = sole.multiplyMatrices(shin, foot.matrix).elements
    return m[13] - 0.105 * m[5] + min(-0.18 * m[9], 0.07 * m[9]) - 0.05 * Math.abs(m[1])
  }
  let yaw,
    bank = 0,
    swing = 0,
    swingV = 0,
    lift = 0,
    liftV = 0,
    target = 0,
    hurt = 1,
    hp
  let slot = 0,
    age = 10,
    dash = 10,
    fire = 10,
    shot = 0
  const last = [0, 0, 0, 0, 0]
  let initialized = false
  function animate(a, t, dt, layer, { side, run, air, landing, speed, pull, down, stand, slide }) {
    const damp = (x, y, k) => x + (y - x) * (1 - exp(-k * dt))
    // Counters survive snapshot loss, including resets of a cooldown by an item.
    if (a.resetPreview) slot = 0
    age += dt
    dash += dt
    fire += dt
    for (let j = 0; j < 5; j++) {
      const count = a.casts?.[j] ?? (j === 0 ? a.shots : 0) ?? 0
      if (initialized && count > last[j]) {
        if (j === 4) dash = 0
        else if (j === 0) {
          fire = 0
          shot = count
        } else {
          slot = j
          age = 0
        }
      }
      last[j] = count
    }
    initialized = true
    const spin = clamp(angleDelta(yaw ?? a.yaw, a.yaw) / max(0.001, dt) / 5)
    yaw = a.yaw
    bank = damp(bank, spin, 9)
    if (a.hp < hp) hurt = 0
    hp = a.hp
    hurt = hp > 0 ? hurt + dt : 2
    const flinch = pulse(hurt, 0.045, 0.052, 0.28) * (1 - down)
    const evade = pulse(dash, 0.067, 0.14, 0.42) * (1 - down)
    const recoil = pulse(fire, 0.042, 0.054, h === 5 ? 0.36 : 0.23) * (1 - down)
    const rise = clamp(a.vy * 0.061 || 0)
    const flight = air * (1 - down)
    const swingPhase = t * 4.6
    const w = (s, r, hold, end) => (s === slot ? pulse(age, r, hold, end) * (1 - down) : 0)
    let a1 = w(1, 0.13, 0.3, 0.63),
      a2 = w(2, 0.14, 0.42, 0.75),
      a3 = w(3, 0.21, 0.69, 1.13)
    let trail = 0,
      twist = 0
    function arm(s, k, x, spread, bend, turn = 0, cross = 0) {
      if (k <= 0) return
      const n = s > 0 ? 'R' : 'L'
      layer(b[n + 'UpperArm'], k, x, s * turn, s * spread)
      layer(b[n + 'Forearm'], k, bend, s * cross, -s * 0.075)
    }
    function both(k, x, z, bend, turn, cross) {
      arm(-1, k, x, z, bend, turn, cross)
      arm(1, k, x, z, bend, turn, cross)
    }
    function leg(s, k, x, bend, z = 0, foot = -0.25) {
      const n = s > 0 ? 'R' : 'L'
      layer(b[n + 'Thigh'], k, x, 0, s * z)
      layer(b[n + 'Calf'], k, bend, 0, 0)
      layer(b[n + 'Foot'], k, foot, 0, 0)
    }
    b.Spine.rotateZ(-(bank * 0.22 + evade * 0.19) * (run + 0.55 * flight))
    b.Spine.rotateX(0.17 * flinch - 0.32 * evade + 0.13 * flight * rise)
    b.Head.rotateX(-0.105 * flinch + 0.16 * evade + 0.1 * landing)
    b.Head.rotateZ(0.084 * bank)
    b.Head.rotateY(-0.18 * bank)
    b.Pelvis.position.y -= 0.062 * evade
    b.RThigh.rotateX(flight * (0.21 * rise + 0.13 * pull))
    b.LCalf.rotateX(flight * (-0.26 * rise - 0.19 * pull))
    arm(-1, evade, -0.78, 0.48, 0.38)
    arm(1, evade, 0.43, 0.3, 1.18)
    if (h === 5) {
      arm(1, recoil, 1.12, 0.32, 0.34, -0.91 + 1.76 * smooth(fire, 0.025, 0.25))
      twist = 0.43 * recoil * cos(fire * 13)
      trail = 0.57 * recoil
    } else {
      const s = h === 4 && shot % 2 ? -1 : 1
      arm(
        s,
        recoil,
        1.18 + (a.pitch || 0) * 0.7 + (h === 3 ? 0.34 : 0.1) * recoil,
        0.115,
        h === 2 ? 0.44 : 0.2,
        0.09,
      )
      b.Spine2.rotateX(recoil * (h === 2 ? 0.16 : 0.064))
      twist = 0.087 * recoil * s
    }
    switch (h) {
      case 0: {
        const fan = sin(age * 25)
        arm(1, a1, 1.18 + 0.09 * fan, 0.13, 0.32, 0.51 * sin(age * 10))
        arm(-1, a1, 0.61, 0.09, 1.29, 0.43, 0.82)
        twist += a1 * 0.39 * cos(age * 9)
        // Somersault around the hips, easing into a tight tuck, then opening before contact.
        a2 = w(2, 0.14, 0.39, 0.59)
        if (slot === 2 && age < 0.59 && a.hp > 0) {
          b.Pelvis.rotateX(-2 * PI * smooth(age, 0.024, 0.566))
          b.Pelvis.position.y += 0.13 * a2
          b.Spine.rotateX(-0.65 * a2)
          b.Head.rotateX(-0.33 * a2)
          for (const s of [-1, 1]) leg(s, a2, 1.73 + s * 0.21, -2.21, 0.12)
          both(a2, 0.94, 0.35, 1.05, 0.21)
        }
        a3 = w(3, 0.17, 1.09, 1.43)
        arm(1, a3, 2.35 + 0.24 * cos((2 * PI * age) / 0.45), 0.22, 0.29, -0.14)
        arm(-1, a3, -0.42, 0.75, 0.22)
        twist += 0.43 * a3
        trail = max(a1, a2, 0.78 * a3)
        break
      }
      case 1: {
        a1 = w(1, 0.12, 0.56, 1.13)
        both(a1, -0.64, 0.45, 0.15)
        b.Spine.rotateX(-0.23 * a1)
        leg(-1, a1, 0.61, -1.26, 0.16)
        a2 = w(2, 0.34, 0.78, 1.25)
        both(a2, 0.45, 0.26 + 1.06 * smooth(age, 0.21, 0.58), 0.32)
        a3 = w(3, 0.24, 1.32, 1.85)
        arm(-1, a3, 2.65, 0.24, 0.36)
        arm(1, a3, -0.15, 1.17, 0.37)
        twist += 0.31 * a3
        trail = max(a1, a2, a3)
        break
      }
      case 2: {
        a1 = w(1, 0.105, 0.38, 0.73)
        b.Spine.rotateX(-0.45 * a1)
        twist += 0.68 * a1
        arm(1, a1, 0.83, 0.38, 1.44, 0.5)
        arm(-1, a1, -0.83, 0.44, 0.65)
        a2 = w(2, 0.18, 0.85, 1.27)
        both(a2, 0.67, 0.21, 1.45, 0.42, 0.66)
        const hammer = smooth(age, 0.56, 0.85)
        a3 = w(3, 0.31, 0.9, 1.34)
        both(a3, 2.38 - 1.53 * hammer, 0.49 - 0.34 * hammer, 0.44)
        b.Spine.rotateX(a3 * (0.21 - 0.98 * hammer))
        b.Pelvis.position.y -= 0.132 * a3 * hammer
        for (const s of [-1, 1]) leg(s, a3, 0.68, -1.24, 0.28, 0.41)
        trail = max(a1, 0.72 * a2, a3 * hammer)
        break
      }
      case 3: {
        a1 = w(1, 0.23, 0.61, 0.96)
        const cast = smooth(age, 0.23, 0.49)
        both(a1, 0.51 + 0.94 * cast, 0.69 - 0.48 * cast, 1.18 - 0.99 * cast, 0.35)
        a2 = w(2, 0.13, 0.31, 0.73)
        twist += 0.87 * a2 * cos(age * 8)
        both(a2, -0.35, 1.39, 0.24)
        a3 = w(3, 0.36, 2.51, 2.97)
        const bloom = smooth(age, 0.28, 0.99)
        both(a3, 0.95 + 1.43 * bloom, 1.29 - 0.28 * bloom, 0.32 + 0.11 * sin(age * 9))
        b.Spine.rotateX(0.155 * a3)
        b.Head.rotateX(0.14 * a3 * sin(age * 3))
        trail = max(a1, a2, a3)
        break
      }
      case 4: {
        a1 = max(a1, pull * (1 - down))
        arm(-1, a1, 2.29 + 0.14 * rise, 0.16, 0.14, 0.07)
        arm(1, a1, -0.64, 0.95, 0.22)
        twist -= 0.4 * a1
        b.Spine.rotateX(0.25 * a1)
        leg(-1, a1, 0.53 + 0.49 * rise, -1.43, 0.21)
        leg(1, a1, 0.81 - 0.45 * rise, -0.65, 0.26)
        a2 = w(2, 0.115, 0.31, 0.69)
        leg(1, a2, 1.38, -0.11, 0.05)
        leg(-1, a2, 0.93, -1.77, 0.37)
        both(a2, -0.52, 0.76, 0.46)
        b.Spine.rotateX(0.37 * a2)
        arm(-1, a3, 1.58, 0.13, 0.16)
        arm(1, a3, -1, 0.58, 0.25)
        b.Spine.rotateX(-0.36 * a3)
        trail = max(0.46 * a1, a2, a3)
        break
      }
      case 5: {
        const cut = smooth(age, 0.075, 0.36)
        a1 = w(1, 0.095, 0.31, 0.58)
        arm(1, a1, 1.3, 0.39, 0.31, -0.98 + 2 * cut)
        arm(-1, a1, -0.37, 1.2, 0.33)
        twist += a1 * (0.84 - 1.65 * cut)
        a2 = w(2, 0.16, 0.89, 1.2)
        arm(1, a2, 0.86, 0.19, 1.41, 0.4, 0.97)
        arm(-1, a2, 1.16, 0.52, 0.21)
        twist -= 0.51 * a2
        a3 = w(3, 0.15, 1.68, 2.1)
        const sweep = sin((age * PI) / 0.33)
        arm(1, a3, 1.31 + 0.53 * cos(age * 9), 0.32, 0.42, 1.26 * sweep)
        arm(-1, a3, -0.68, 1.04, 0.39, -0.45 * sweep)
        twist -= 0.77 * a3 * sweep
        if (a1 + a2 + a3 > 0) {
          trail = max(a1, 0.57 * a2, a3)
        }
      }
    }
    const exertion = max(trail, flinch, 0.5 * evade, 0.34 * run, 0.32 * recoil)
    effort = damp(effort, 0.036 + 0.043 * (1 + sin(t * 2.23)) + 0.72 * exertion, 11)
    b['lip-1'].morphTargetInfluences[0] = b.mouth.morphTargetInfluences[0] = effort
    // Bend the loaded knee and shift the hips opposite the reach. Leave the
    // running cycle and dedicated airborne leg poses in control during travel.
    const plantedCast =
      (1 - air) *
      (1 - run) *
      (1 - slide) *
      (1 - down) *
      (h === 4 ? 0 : h === 0 ? max(a1, a3) : h === 2 ? a2 : h === 1 ? max(a2, a3) : max(a1, a2, a3))
    shift = damp(shift, clamp(twist * 1.5) * plantedCast, 14)
    b.Pelvis.position.x = 0.082 * shift + 0.012 * stand * sin(t * 1.43)
    b.Pelvis.rotateY(0.18 * shift)
    b.Spine.rotateZ(0.113 * shift)
    for (const s of [-1, 1]) {
      const n = s > 0 ? 'R' : 'L',
        bend = (h === 5 ? 0.35 : 0.18) * plantedCast + 0.108 * s * shift
      b[n + 'Thigh'].rotateX(bend)
      b[n + 'Thigh'].rotateZ(0.104 * shift + s * 0.074 * plantedCast)
      b[n + 'Calf'].rotateX(-1.83 * bend)
      b[n + 'Foot'].rotateX(0.83 * bend)
    }
    b.Spine.rotateY(0.38 * twist)
    b.Spine2.rotateY(0.62 * twist)
    b.Head.rotateY(-0.61 * twist)
    // Damped secondary motion. Small integration steps keep long strands stable at low frame rates.
    const lateral = clamp(
      -0.57 * side - 0.8 * bank + (0.76 * (target - twist)) / max(0.1, dt * 10) + 0.08 * sin(t * 2),
    )
    target = twist
    const drag = clamp(0.042 * speed - 0.28 * rise + 0.27 * evade - 0.46 * landing + 0.19 * trail)
    for (let step = min(0.1, dt); step > 0; step -= 1 / 120) {
      const d = min(step, 1 / 120)
      swingV += (133 * (lateral - swing) - 13 * swingV) * d
      liftV += (108 * (drag - lift) - 12 * liftV) * d
      swing += swingV * d
      lift += liftV * d
    }
    const hair = b.hair.morphTargetInfluences
    hair[0] = swing
    hair[1] = max(-0.13, lift)
    hair[2] = (0.26 + 0.44 * run + 0.25 * flight) * sin(swingPhase) + 0.19 * cos(t * 2.1) + 0.045 * swingV
    for (const s of [-1, 1]) {
      b['brow' + s].position.y += 0.0018 * flinch - 0.0022 * trail + 0.0009 * s * stand * cos(t * 1.53)
    }
    // A short, frame-rate independent follow-through on every joint also blends
    // interruptions such as firing during a landing or chaining a second cast.
    const follow = 1 - exp(-dt * 33)
    for (const [bone, q] of tracked) {
      if (first) q.copy(bone.quaternion)
      else q.slerp(bone.quaternion, follow)
      bone.quaternion.copy(q)
    }
    first = false
    const planted =
      (1 - air) * (1 - slide) * (1 - down) * (1 - (h === 0 || h === 4 ? a2 : 0)) * (1 - (h === 2 ? a3 : 0))
    if (planted > 0.001) {
      b.Pelvis.updateMatrix()
      const ground = min(contact('R'), contact('L'))
      // Keep an aerial phase at full stride. Limit the correction when
      // transitioning between a tucked air pose and grounded locomotion.
      const clearance = 0.42 * run * max(0, ground) * smooth(ground, 0.017, 0.102)
      b.Pelvis.position.y += planted * max(-0.098, min(0.085, clearance - ground))
    }
    const strength = max(trail, evade)
    right.draw(b.RHand, strength, dt, h === 5)
    left.draw(b.LHand, strength * 0.91, dt, false)
    foot.draw(b.RFoot, h === 4 ? a2 : 0, dt, false)
  }
  return {
    animate,
    dispose() {
      left.dispose()
      right.dispose()
      foot.dispose()
    },
  }
}
