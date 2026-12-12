import { jointMotion } from './inertia.js'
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
  const settle = jointMotion(b)
  let hookAngle = 2.2,
    hookTurn = 0,
    brace = 0,
    rootY,
    rootX,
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
  let swim = 0,
    stroke = 0,
    turnLoad = 0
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
    if (a.resetPreview) {
      slot = 0
      fire = dash = 10
    }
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
    if (a.hp < hp && !a.submerged) hurt = 0
    hp = a.hp
    hurt = hp > 0 ? hurt + dt : 2
    const flinch = pulse(hurt, 0.045, 0.052, 0.28) * (1 - down)
    const evade = pulse(dash, 0.067, 0.14, 0.42) * (1 - down)
    const recoil = pulse(fire, 0.042, 0.054, h === 5 ? 0.36 : 0.23) * (1 - down)
    const rise = clamp(a.vy * 0.061 || 0)
    swim = damp(swim, a.swim && a.hp > 0 ? 1 : 0, 10)
    const flight = air * (1 - down) * (1 - swim)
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
    // Hold a ready stance across a burst. Recoil is an impulse on top so
    // automatic fire never drops the elbow between two adjacent snapshots.
    const hold = [0.39, 0.195, 0.66, 0.49, 0.25, 0.24][h]
    brace = damp(brace, fire < hold ? 1 : 0, fire < hold ? 33 : 8)
    const ready = brace * (1 - down)
    const aimPitch = (a.pitch || 0) * 0.78
    const kick = (1 - exp(-fire * 95)) * exp(-fire * 12) * 1.56
    if (h === 5) {
      const reverse = shot % 2 ? 1 : -1
      const cut = smooth(fire, 0.033, 0.224)
      const sweep = reverse * (2 * cut - 1)
      const arc = pulse(fire, 0.042, 0.226, 0.395) * (1 - down)
      arm(1, arc, 1.09 + 0.49 * sin(cut * PI) - 0.29 * sweep, 0.42, 0.47 - 0.28 * sin(cut * PI), 1.27 * sweep)
      arm(-1, arc, -0.42 + 0.36 * sweep, 1.02, 0.44, -0.42 * sweep)
      b.RHand.rotateX(arc * (0.52 - 0.94 * cut))
      b.Spine.rotateX(-0.24 * arc * sin(PI * cut))
      twist = -0.57 * arc * sweep
      trail = 0.92 * arc
    } else if (h === 3) {
      const sign = shot % 2 ? -1 : 1
      const thrust = pulse(fire, 0.075, 0.18, 0.49) * (1 - down)
      arm(sign, ready, 0.94 + aimPitch + 0.55 * thrust, 0.41 - 0.23 * thrust, 0.98 - 0.91 * thrust, 0.22)
      arm(-sign, ready, 0.25, 0.93 + 0.32 * thrust, 0.44, -0.12)
      twist = -0.38 * sign * thrust
      trail = 0.75 * thrust
    } else {
      const active = h === 4 && shot % 2 ? -1 : 1
      for (const s of [-1, 1]) {
        const main = s === active
        const heavy = h === 2
        const punch = kick * (main ? 1 : heavy ? 0.68 : 0) * ready
        if (main || heavy || h === 4) {
          arm(
            s,
            ready,
            1.16 + aimPitch + (heavy ? 0.2 : 0.12) * punch,
            heavy ? 0.31 : 0.11,
            (heavy ? 0.46 : 0.17) + 0.25 * punch,
            0.078,
          )
          b[(s === 1 ? 'R' : 'L') + 'Hand'].rotateX(0.13 * ready + 0.17 * punch)
        } else arm(s, 0.81 * ready, 0.33, 0.17, 1.04, 0.38, 0.73)
      }
      b.Spine2.rotateX(kick * ready * (h === 2 ? 0.183 : 0.071))
      twist = (0.11 * ready + 0.071 * kick) * active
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
        const beat = sin((age * PI) / 0.32)
        b.Spine.rotateX((0.143 + 0.06 * beat) * a3)
        b.LHand.rotateZ(0.43 * a3 * beat)
        b.RHand.rotateZ(-0.43 * a3 * beat)
        twist += a3 * 0.23 * sin(age * 3.35)
        b.Head.rotateX(0.14 * a3 * sin(age * 3))
        trail = max(a1, a2, a3)
        break
      }
      case 4: {
        a1 = max(a1, pull * (1 - down))
        // Keep reaching toward the actual anchor while passing beneath it.
        let reach = 2.29 + 0.14 * rise,
          sideways = 0.07
        if (Number.isFinite(a.rope?.x) && Number.isFinite(a.x)) {
          const dx = a.rope.x - a.x,
            dz = a.rope.z - a.z,
            dy = a.rope.y - a.y - 1.46
          const f = dx * sin(a.yaw) - dz * cos(a.yaw)
          const lateral = dx * cos(a.yaw) + dz * sin(a.yaw)
          reach = Math.min(3.44, Math.max(1.14, PI / 2 + Math.atan2(dy, f)))
          sideways = 0.68 * clamp(lateral / Math.max(1, Math.hypot(f, dy)))
        }
        hookAngle = damp(hookAngle, reach, 17)
        hookTurn = damp(hookTurn, sideways, 12)
        arm(-1, a1, hookAngle, 0.16, 0.12, hookTurn)
        arm(1, a1, -0.64, 0.95, 0.22)
        twist -= 0.4 * a1
        b.Spine.rotateX((0.26 - 0.25 * rise) * a1)
        b.Pelvis.rotateZ(0.32 * a1 * rise)
        b.Spine2.rotateZ(-0.16 * a1 * rise)
        b.Head.rotateX(0.22 * a1 * rise)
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
        const sweep = Math.tanh(1.59 * sin((age * PI) / 0.33))
        arm(1, a3, 1.31 + 0.53 * cos(age * 9), 0.32, 0.42, 1.26 * sweep)
        arm(-1, a3, -0.68, 1.04, 0.39, -0.45 * sweep)
        twist -= 0.77 * a3 * sweep
        b.Spine.rotateX(-0.26 * a3 * (1 - sweep * sweep))
        b.RHand.rotateX(-0.47 * a3 * cos(age * 9.52))
        b.Pelvis.rotateZ(0.18 * sweep * a3)
        if (a1 + a2 + a3 > 0) {
          trail = max(a1, 0.57 * a2, a3)
        }
      }
    }
    const exertion = max(trail, flinch, 0.5 * evade, 0.34 * run, 0.32 * recoil)
    effort = damp(effort, 0.036 + 0.043 * (1 + sin(t * 2.23)) + 0.53 * exertion, 11)
    b['lip-1'].morphTargetInfluences[0] = b.mouth.morphTargetInfluences[0] = effort
    // Bend the loaded knee and shift the hips opposite the reach. Leave the
    // running cycle and dedicated airborne leg poses in control during travel.
    const plantedCast =
      (1 - air) *
      (1 - run) *
      (1 - slide) *
      (1 - down) *
      (h === 4
        ? 0
        : h === 0
          ? max(a1, a3)
          : h === 2
            ? a2
            : h === 1
              ? max(a2, a3)
              : max(a1, a2, a3, 0.73 * trail))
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
    // The shoulders roll into each pull, with the recovery arm above the water.
    // Casting releases the hands independently from the hips and flutter kick.
    if (swim > 0.001) {
      const drive = min(1, speed * 0.15)
      stroke += dt * (3.2 + drive * 3.7)
      const w = swim * (1 - down),
        reach = w * (1 - max(ready, a1, a2, a3, evade))
      const pitch = w * (0.23 + drive * 0.79 - rise * 0.34)
      b.Pelvis.position.y += w * (0.17 + 0.09 * drive + 0.025 * sin(2 * stroke))
      b.Pelvis.rotateX(-pitch)
      b.Spine2.rotateZ(0.23 * reach * sin(stroke))
      b.Head.rotateX(pitch * 0.73)
      for (const s of [-1, 1]) {
        const u = stroke + (s === 1 ? 0 : PI)
        const recovery = max(0, cos(u))
        const pull = sin(u)
        arm(
          s,
          reach,
          0.56 + drive * (0.65 + pull * 1.45),
          0.91 + 0.37 * recovery,
          0.48 + recovery * 0.85,
          -0.32 * pull,
        )
        leg(s, w, 0.12 + 0.26 * cos(u * 3), -0.29 - 0.23 * sin(u * 3), 0.11, -0.52)
      }
    }
    // Plant the outside leg on direction changes. Let the chest lead the hips
    // out of the turn and follow the shot back to the sightline.
    turnLoad = damp(turnLoad, bank * run + side * 0.38 * run, 7)
    b.Pelvis.rotateZ(-0.09 * turnLoad)
    b.Spine2.rotateY(-0.115 * turnLoad)
    b.Head.rotateY(0.08 * turnLoad)
    b.Pelvis.position.y -= 0.042 * Math.abs(turnLoad)
    b.Spine.rotateX(0.048 * kick * (1 - down))
    b.Spine2.rotateX(-0.035 * kick * (1 - down))
    // A short, frame-rate independent follow-through on every joint also blends
    // interruptions such as firing during a landing or chaining a second cast.
    settle(dt)
    rootX = damp(rootX ?? b.Pelvis.position.x, b.Pelvis.position.x, 28)
    rootY = damp(rootY ?? b.Pelvis.position.y, b.Pelvis.position.y, 42)
    b.Pelvis.position.x = rootX
    b.Pelvis.position.y = rootY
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
