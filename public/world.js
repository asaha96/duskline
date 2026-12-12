import { landmarks } from './landmarks.js'
import { atmosphere, warning } from './atmosphere.js'
import { bossRig, drops } from './campaign.js'
import { wake } from './wake.js'
import { firmament, gardens } from './horizon.js'
import * as T from './three.module.js'
import { createHero } from './heroes.js'
import { createEnemy } from './enemies.js'
import { LocalMotion, Playback, Track } from './motion.js'
import { heroes, layout } from './data.js'
const { sin, cos, PI, abs, min, max } = Math,
  TAU = PI * 2
const vec = (x, y, z) => new T.Vector3(x, y, z),
  xyz = (a) => vec(a.x, a.y, a.z)
const geom = {
  box: new T.BoxGeometry(),
  orb: new T.IcosahedronGeometry(0.5, 1),
  gem: new T.OctahedronGeometry(0.5),
  hat: new T.CylinderGeometry(0.43, 0.5, 1, 10),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 8),
  cone: new T.ConeGeometry(0.5, 1, 8),
  ring: new T.RingGeometry(0.96, 1, 64),
  circle: new T.CircleGeometry(1, 24),
}
const shade = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader:
    'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'varying vec2 v;void main(){float r=distance(v,vec2(.5));gl_FragColor=vec4(.018,.012,.036,.72*(1.-smoothstep(.04,.5,r)));}',
})
const materials = new Map(),
  ink = 0x152230,
  black = 0x101320,
  gold = 0xcb8743,
  ivory = 0xffebb2
function material(c, lit) {
  const id = c + '_' + lit
  if (!materials.has(id))
    materials.set(
      id,
      lit
        ? new T.MeshStandardMaterial({ color: c, flatShading: true })
        : new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }),
    )
  return materials.get(id)
}
function part(g, type, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, glow = false) {
  let m = new T.Mesh(geom[type], material(c, !glow))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.rotation.set(rx, ry, rz)
  g.add(m)
  return m
}
function line(g, a, b, w, c, lit = true) {
  let v = b.clone().sub(a),
    p = a.clone().lerp(b, 0.5)
  let m = part(g, 'rod', c, p.x, p.y, p.z, w, v.length(), w, 0, 0, 0, lit)
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return m
}
const ring = (g, c, x, y, z, r) => part(g, 'ring', c, x, y, z, r, r, 1, -PI / 2, 0, 0, true)
function boxTram(g) {
  part(g, 'box', 0x973321, 0, 1.3, 0, 2.05, 1.85, 4.75)
  part(g, 'box', 0xffbc64, 0, 1.76, 0, 2.16, 0.71, 4.88, 0, 0, 0, true)
  for (const s of [-1, 1]) {
    part(g, 'box', gold, 0, 1.22, 2.4 * s, 2.24, 0.14, 0.08)
    part(g, 'box', ink, 0, 1.74, 2.455 * s, 0.092, 0.8, 0.061)
    part(g, 'box', ink, 0, 0.43, 2.45 * s, 2.22, 0.3, 0.21)
    for (const j of [-1, 1]) part(g, 'box', black, 0.76 * j, 0.25, 1.39 * s, 0.41, 0.55, 0.68)
  }
  part(g, 'box', gold, 0, 2.51, 0, 1.27, 0.15, 3.33)
  part(g, 'box', ink, 0, 2.32, 0, 2.24, 0.23, 5.02)
  for (let j = -2; j <= 2; j++) part(g, 'box', ink, 0, 1.76, j * 0.98, 2.21, 0.81, 0.14)
  for (const i of [-1, 1]) part(g, 'orb', ivory, i * 0.7, 0.93, 2.39, 0.29, 0.29, 0.29, 0, 0, 0, true)
}
function batch(g) {
  const groups = new Map()
  for (const o of g.children) {
    let k = o.geometry.id + '-' + o.material.id
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(o)
  }
  g.clear()
  for (let arr of groups.values()) {
    let a = arr[0],
      m = new T.InstancedMesh(a.geometry, a.material, arr.length)
    arr.forEach((o, i) => {
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.receiveShadow = true
    if (a.geometry === geom.box && a.scale.y > 1 && a.position.y < 6) m.castShadow = true
    g.add(m)
  }
}
function build(scene, d) {
  let seed = 82 + d,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sky = [0xffb568, 0x7edce6, 0xe38080, 0xf95a32, 0x8684bb][d],
    haze = [0xf2b285, 0x83cdde, 0xc58495, 0xa24737, 0x716896][d]
  scene.background = new T.Color(sky)
  scene.fog = new T.FogExp2(haze, 0.0084)
  scene.add(new T.HemisphereLight([0xffede1, 0xccfff9, 0xffdfed, 0xffd1ab, 0xb1c3ff][d], 0xb799a6, 1.75))
  const key = new T.DirectionalLight(0xffdb94, 2.65)
  key.position.set(48, 82, -49)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  Object.assign(key.shadow.camera, { near: 1, far: 205, left: -79, right: 79, top: 79, bottom: -79 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.038
  key.shadow.bias = -0.00036
  key.shadow.radius = 2.5
  scene.add(key)
  const fill = new T.DirectionalLight(0xaacbff, 0.87)
  fill.position.set(6, 3, 7)
  scene.add(fill)
  const dome = firmament(scene, d)
  const leaves = gardens(scene, d, rand)
  const city = new T.Group()
  scene.add(city)
  const box = (...args) => part(city, 'box', ...args)
  // Suspended city wards with lamp galleries, vanes and luminous lift shafts.
  const lamp = [0xffb141, 0x5dfce1, 0xff7786, 0xff6b16, 0x7be6ff][d]
  for (let i = 0; i < (d === 0 ? 9 : 0); i++) {
    const a = (i * TAU) / 9 + 0.074,
      x = 119 * sin(a),
      z = -119 * cos(a),
      y = 19 + rand() * 12
    const column = (type, col, x, y, z, w, height, lit = false) =>
      part(city, type, col, x, y, z, w, height, w, 0, 0, 0, lit)
    part(city, 'cone', ink, x, y - 4, z, 24, 12, 24, PI)
    for (let k = 0; k < 3; k++)
      column('rod', k === 1 ? lamp : black, x, y + k * 0.48, z, 25 - k, 0.52, k === 1)
    for (let j = 0; j < 8; j++) {
      const b = j * 2.4,
        r = j === 0 ? 0 : 7 + rand() * 2,
        u = x + r * sin(b),
        v = z + r * cos(b)
      const ht = j === 0 ? 22 : rand() * 11 + 3,
        w = j === 0 ? 8 : 4
      column('rod', ink, u, y + ht / 2 + 1, v, w, ht)
      for (const p of [0.24, 0.86, 0.95]) column('rod', lamp, u, y + ht * p + 1, v, w * 1.045, 0.21, true)
      column('cone', black, u, y + ht + w * 0.64 + 1, v, w * 1.18, w * 1.28)
      column('rod', gold, u, y + ht + w * 1.3 + 1, v, 0.14, 4)
      for (let k = 0; k < 6; k++) {
        const f = (k * TAU) / 6
        box(
          k % 2 ? lamp : gold,
          u + w * 0.476 * sin(f),
          y + ht * 0.59,
          v + w * 0.476 * cos(f),
          0.24,
          ht * 0.47,
          0.22,
          0,
          f,
          0,
          true,
        )
      }
    }
    for (let j = 0; j < 11; j++) {
      const angle = j * 2.399,
        radius = rand() * 7
      column(
        'rod',
        j % 3 ? 0x7adada : ivory,
        x + radius * sin(angle),
        y - 17,
        z + radius * cos(angle),
        0.11 + rand() * 0.26,
        26 + rand() * 12,
        true,
      )
    }
  }
  for (let j = 0; j < (d === 2 ? 0 : 112); j++) {
    let a = j * 2.4,
      rad = 106 + rand() * 79,
      x = sin(a) * rad,
      z = cos(a) * rad,
      w = 6 + rand() * 11
    let h = (rand() ** 2 * 47 + 2) * (rad / 110),
      c = pick([0x334153, 0x3c3746, 0x333141, 0x24334b, 0x433b49], rand)
    if (j % 5 === 0) h *= 0.47
    if (abs((a % TAU) - 2.71) < 0.22) h *= 0.29
    if (d === 3) {
      const height = 30 + rand() * 77
      part(city, 'cone', c, x, height / 2 - 22, z, w * 5, height, w * 5)
      if (j % 4 === 0)
        part(city, 'cone', lamp, x, height * 0.89 - 22, z, w * 1.23, height * 0.24, w * 1.23, 0, 0, 0, true)
      continue
    }
    if (d === 1) {
      if (j % 3 === 0) {
        part(city, 'rod', ink, x, h * 0.5 - 18, z, w * 0.45, h + 36, w * 0.45)
        part(city, 'rod', lamp, x, h + 0.3, z, w * 0.51, 0.85, w * 0.51, 0, 0, 0, true)
        box(gold, x, h + 4, z, 1, 8, 1)
        box(ink, x, h + 7, z, 25, 0.75, 1, 0, a)
        line(city, vec(x, h + 12, z), vec(x + 12 * cos(a), h + 7, z - 12 * sin(a)), 0.21, ink)
      }
      continue
    }
    box(c, x, h / 2 - 25, z, w, h + 50, w)
    if (j % 3 !== 1) {
      for (const side of [-1, 1]) {
        box(lamp, x + side * w * 0.495, h - 13, z, w * 0.027, 26, w + 0.03, 0, 0, 0, true)
        box(ink, x + side * w * 0.49, h - 13, z, w * 0.038, 26, w - 0.3)
      }
      box(lamp, x, h - 0.44, z, w + 0.18, 0.18, w + 0.18, 0, 0, 0, true)
    }
    box(ink, x, h, z, w + 0.5, 0.5, w + 0.5)
    if (j % 3 === 0) {
      box(c, x, h + 2, z, w * 0.7, 5, w * 0.7)
      box(c, x, h + 5, z, w * 0.47, 3, w * 0.47)
      part(city, 'cone', c, x, h + 10, z, w * 0.47, 8, w * 0.47)
      box(black, x, h + 15, z, 0.2, 10, 0.2)
      box(0xffad61, x, h + 20, z, 0.4, 0.6, 0.4, 0, 0, 0, true)
    } else if (j % 3 === 1) {
      part(city, 'rod', 0x562f2a, x, h + 3, z, 3.5, 4, 3.5)
      part(city, 'cone', black, x, h + 5.7, z, 4.1, 1.7, 4.1)
    }
    for (let k = -2; k <= 2; k++) {
      let px = abs(z) > abs(x) ? x + (k * w) / 6 : x - Math.sign(x) * (w / 2 + 0.06)
      let pz = abs(z) > abs(x) ? z - Math.sign(z) * (w / 2 + 0.06) : z + (k * w) / 6
      for (let y = h - 2; y > -10; y -= 3.25)
        if (rand() < 0.48) box(rand() < 0.3 ? 0xffc278 : 0x192838, px, y, pz, 0.8, 1.65, 0.8)
    }
  }
  if (d === 1) box(0x0d728a, 0, -7, 0, 450, 0.2, 450)
  if (d === 3) box(0xfc5119, 0, -12, 0, 450, 0.2, 450, 0, 0, 0, true)
  if (d === 4)
    for (let i = 0; i < 3; i++) {
      const halo = ring(city, i === 0 ? 0xffc659 : lamp, 0, 43, -105, 34 + i * 6)
      halo.rotation.x = 0.13
      halo.rotation.y = 0.13 * i
    }
  landmarks(d, {
    box,
    rand,
    beam: (a, b, w, c, glow = false) => line(city, vec(...a), vec(...b), w, c, glow),
    ring: (c, x, y, z, r, angle) => (ring(city, c, x, y, z, r).rotation.x = angle),
    ...Object.fromEntries(
      ['rod', 'cone', 'orb'].map((type) => [
        type,
        (c, x, y, z, w, h, lit = false) => part(city, type, c, x, y, z, w, h, w, 0, 0, 0, lit),
      ]),
    ),
  })
  if (!d)
    for (let j = 0; j < 4; j++) {
      let a = (j * PI) / 2,
        k = cos(a),
        s = sin(a),
        v = (i, y) => vec(i * k - 59 * s, y, i * s + 59 * k)
      for (let i = -56; i <= 56; i += 14) {
        let p = v(i, 0)
        box(ink, p.x, 1.3, p.z, 1.5, 2.6, 1.5)
        box(gold, p.x, 2.63, p.z, 1.7, 0.18, 1.7)
        part(city, 'gem', 0xffcd74, p.x, 3.25, p.z, 0.78, 1.3, 0.78, 0, 0, 0, true)
        if (i % 56 === 0) {
          box(ink, p.x, 7, p.z, 0.38, 15, 0.38)
          box(ink, p.x, 14, p.z, 3, 1, 1.5, 0, -a)
          if (i < 56)
            for (let l = 0; l < 16; l++)
              line(
                city,
                v(i + l * 3.5, 14 - sin((l * PI) / 16) * 4),
                v(i + (l + 1) * 3.5, 14 - sin(((l + 1) * PI) / 16) * 4),
                0.1,
                black,
                false,
              )
        }
      }
      for (let y of [0.4, 1]) line(city, v(-57, y), v(57, y), 0.18, ink, false)
    }
  const tile = [0x374961, 0x224754, 0x514857, 0x57322b, 0x30375e][d]
  for (const c of [tile, tile + 0x040403, tile - 0x030303]) {
    const floor = material(c, true)
    floor.roughness = 0.42
    floor.metalness = 0.26
    floor.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 tilePos;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntilePos=position;')
      shader.fragmentShader =
        'varying vec3 tilePos;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
       vec2 st=abs(tilePos.xz);
       float seam=max(st.x,st.y);
       float edge=smoothstep(.481,.49,seam);
       float streak=.5+.5*sin(st.y*525.+sin(st.x*12.));
       diffuseColor.rgb*=1.-.28*edge+.042*streak;
       if(length(st-.45)<.009) diffuseColor.rgb*=.37;
       if(seam>.474&&seam<.478) diffuseColor.rgb+=.033;
     `,
        )
    }
  }
  box(ink, 0, -1.2, 0, 118, 2, 118)
  for (let x = -56; x <= 56; x += 4)
    for (let z = -56; z <= 56; z += 4) {
      box(pick([tile, tile, tile, tile + 0x040403, tile - 0x030303], rand), x, -0.16, z, 3.965, 0.32, 3.965)
    }
  if (d === 0) {
    for (let r of [4, 4.35, 10, 10.35, 54, 54.35]) ring(city, 0xb88951, 0, 0.028, 0, r)
    for (let j = 0; j < 32; j++) {
      let a = (j * TAU) / 32
      box(gold, sin(a) * 9.2, 0.026, cos(a) * 9.2, 0.24, 0.03, j % 4 ? 0.8 : 2.3, 0, a)
    }
    for (let k of [-1, 1])
      for (let v of [4.5, 4.86, 54, 54.3]) {
        box(gold, k * v, 0.03, 0, 0.105, 0.04, 115)
        box(gold, 0, 0.047, k * v, 115, 0.035, 0.105)
      }
  } else if (d === 2 || d === 4) {
    for (const k of [-1, 1]) {
      for (const v of [1.15, 2.68, 9.3])
        box(d === 2 ? gold : lamp, v * k, 0.023, 0, 0.1, 0.038, 115, 0, 0, 0, true)
      for (let j = -27; j <= 27; j++) {
        if (d === 4) box(0x171829, 5.6 * k, 0.026, j * 2.1, 4.4, 0.035, 0.34)
        else box(0xbb6452, 6.5 * k, 0.022, j * 2.08, 6, 0.038, 2)
      }
      if (d === 4) for (const x of [4.3, 6.9]) box(0x7892a6, x * k, 0.088, 0, 0.18, 0.11, 115)
    }
  } else if (d === 3) {
    for (let i = 0; i < 48; i++) {
      let x = rand() * 86 - 43,
        z = rand() * 86 - 43
      for (let j = 0; j < 6; j++) {
        const dx = rand() * 6 - 3,
          dz = rand() * 6 - 3
        line(city, vec(x, 0.007, z), vec(x + dx, 0.007, z + dz), 0.12, 0xff7017)
        x += dx
        z += dz
      }
    }
  }
  const { blocks, pads } = layout(d)
  for (let [x, z] of pads) {
    if (blocks.some(([bx, bz, w, l]) => abs(bx - x) < w / 2 && abs(bz - z) < l / 2)) continue
    part(city, 'rod', ink, x, 0.06, z, 5.6, 0.18, 5.6)
    for (let r of [1, 1.85, 2.61]) ring(city, 0x5effe8, x, 0.16, z, r)
    for (let i of [-1, 1]) box(0x62ffed, x + i * 0.32, 0.18, z, 0.85, 0.05, 0.2, 0, -i * 0.65, 0, true)
  }
  for (let [x, z, w, l, h] of blocks) {
    if (d) {
      const color = [0, 0x734332, 0x894436, 0x382633, 0x253451][d]
      box(color, x, h * 0.5, z, w, h, l)
      box(d === 1 ? 0xb67847 : tile, x, h - 0.11, z, w + 0.02, 0.24, l + 0.02)
      if (d === 1) {
        for (let j = 1; j < w; j++) box(0x643929, x - w * 0.5 + j, h + 0.02, z, 0.046, 0.02, l)
        for (let i of [-1, 1])
          for (let j of [-1, 1])
            part(city, 'rod', ink, x + i * w * 0.46, h / 2, z + j * l * 0.46, 0.56, h + 0.5, 0.56)
      } else if (d === 2) {
        box(ink, x, h - 0.36, z, w + 0.13, 0.5, l + 0.13)
        for (let j = 1; j < w; j += 1.5)
          for (let k of [-1, 1]) box(gold, x - w / 2 + j, h * 0.5, z + k * l * 0.5, 0.14, h, 0.18)
      } else if (d === 3) {
        for (let j = 1; j < w; j += 1.5)
          for (let k of [-1, 1])
            part(city, 'rod', ink, x - w / 2 + j, h * 0.47, z + k * (l * 0.5 - 0.38), 1.45, h * 0.93, 1.45)
      } else {
        for (let j = 1; j < l; j += 2.1)
          for (let k of [-1, 1])
            box(ivory, x + k * w * 0.5, h * 0.58, z - l / 2 + j, 0.11, 1.2, 1.52, 0, 0, 0, true)
      }
      box(lamp, x, h - 0.16, z, w + 0.18, 0.1, l + 0.18, 0, 0, 0, true)
      continue
    }
    box(0x27384a, x, h / 2, z, w, h, l)
    box(lamp, x, h - 0.19, z, w + 0.25, 0.062, l + 0.25, 0, 0, 0, true)
    for (let y of [0.2, h - 0.46, h - 0.1]) {
      box(y === h - 0.46 ? gold : ink, x, y, z, w + 0.21, 0.24, l + 0.21)
    }
    box(tile, x, h, z, w - 0.31, 0.05, l - 0.31)
    for (let u of [-1, 1]) {
      for (let v of [-1, 1]) {
        box(ink, x + u * (w / 2 - 0.23), h / 2, z + v * (l / 2 - 0.23), 0.7, h, 0.7)
        box(gold, x + (u * w) / 2, h / 2, z + (v * l) / 2, 0.16, h, 0.16)
      }
      for (let v = -2; v <= 2; v++) {
        for (let k of [0, 1]) {
          let px = k ? x + u * (w / 2 + 0.02) : x + v * 1.07,
            pz = k ? z + v * 1.07 : z + u * (l / 2 + 0.02)
          box(black, px, h * 0.47, pz, k ? 0.1 : 0.72, h * 0.59, k ? 0.72 : 0.1)
          box(0xffb34c, px, h * 0.6, pz, k ? 0.14 : 0.28, h * 0.23, k ? 0.28 : 0.14, 0, 0, 0, true)
        }
      }
    }
  }
  // Tall details stay outside the playable footprint.
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2
    for (const k of [-1, 1]) {
      const x = k * 56 * cos(a) - 56 * sin(a),
        z = k * 56 * sin(a) + 56 * cos(a)
      box(gold, x, 0.045, z, 1.8, 0.09, 1.8)
    }
    for (let k = -3; k <= 3; k++) {
      const x = k * 16.3 * cos(a) - 58.22 * sin(a),
        z = k * 16.3 * sin(a) + 58.22 * cos(a)
      box(ink, x, 0.128, z, 14, 0.27, 1.86, 0, -a)
      box(lamp, x, 0.294, z, 14.1, 0.046, 1.88, 0, -a, 0, true)
    }
  }
  batch(city)
  return { city, dome, blocks, pads, leaves, key }
}
const pick = (a, rand) => a[Math.floor(rand() * a.length)]
export class World {
  constructor() {
    this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.canvas = this.renderer.domElement
    document.body.prepend(this.canvas)
    this.camera = new T.PerspectiveCamera(68, 1, 0.18, 610)
    const resize = () => {
      this.renderer.setPixelRatio(min(1.5, window.devicePixelRatio))
      this.renderer.setSize(innerWidth, innerHeight)
      this.camera.aspect = innerWidth / innerHeight
      this.camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', resize)
    resize()
    this.labels = document.getElementById('labels')
  }
  // The curtain call is rendered in the combat canvas, with the actual party.
  // Keep the actor rigs and shared materials alive when the scene changes.
  curtain(game) {
    this.closeCurtain()
    for (const anim of this.canvas.getAnimations()) anim.cancel()
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(34, 1, 0.04, 620)
    const sky = firmament(scene, 0)
    const colors = sky.material.uniforms
    colors.haze.value.set(0xffce86)
    colors.sun.value.set(0xff9648)
    colors.zenith.value.set(0x5a476e)
    scene.fog = new T.FogExp2(0xfeae75, 0.028)
    const sun = new T.DirectionalLight(0xffdaaa, 2.52)
    sun.position.set(5, 4, 3)
    const rim = new T.DirectionalLight(0xff9445, 5)
    rim.position.set(-2, 3, -4)
    scene.add(new T.HemisphereLight(0xfff6ee, 0x8987af, 1.39), sun, rim)
    const station = new T.Group(),
      train = new T.Group()
    scene.add(station, train)
    const box = (...a) => part(station, 'box', ...a)
    box(ink, 0, -0.16, 0, 32, 0.3, 9)
    for (let j = -11; j <= 11; j++) box(0x806351, 0, 0, j * 0.36, 32, 0.012, 0.01)
    for (const z of [-2.5, -2.7]) box(gold, 0, 0.004, z, 32, 0.018, 0.083)
    for (let j = 0; j < 44; j++) {
      const x = (j - 22) * 1.35,
        h = 2.1 + 2.1 * sin(j * 21.33) + 2 * sin(j * 8.38),
        z = -22 - 4 * cos(j * 11)
      box(0x342433, x, h * 0.5 - 3, z, 1.31, 6 + h, 2.1)
      part(station, 'cone', 0x241d31, x, h + 0.37, z, 1.87, 1.02, 2.5)
      for (let k = 0; k < 5; k++)
        if (sin(k * 21 + j * 5) > 0)
          box(ivory, x + 0.28, h - 0.4 - 0.62 * k, z + 1.08, 0.14, 0.25, 0.08, 0, 0, 0, true)
    }
    // A brass station clock framing the party against the first sunrise.
    part(station, 'circle', 0xffecac, 5.6, 3.65, -13, 3.5, 3.5, 1, 0, 0, 0, true)
    for (let rad of [3.8, 4.05, 4.14]) ring(station, 0xffbf64, 5.6, 3.65, -12.97, rad).rotation.x = 0
    for (let j = 0; j < 60; j++) {
      const a = (j * PI) / 30
      box(
        0xffda8b,
        5.6 + cos(a) * 4.33,
        3.65 + sin(a) * 4.33,
        -12.96,
        j % 5 ? 0.11 : 0.38,
        0.046,
        0.042,
        0,
        0,
        a,
        true,
      )
    }
    for (let i = 0; i < 7; i++) {
      const x = i * 5.4
      part(train, 'box', 0x582435, x, 0.5, 0, 5.2, 2.15, 1.9)
      part(train, 'box', 0x241926, x, 1.62, 0, 5.3, 0.2, 2.1)
      part(train, 'box', 0xd29552, x, 0.35, 1, 5.22, 0.084, 0.08)
      for (let j = -3; j <= 3; j++)
        part(train, 'box', 0xffd77b, x + j * 0.67, 1, 1, 0.51, 0.62, 0.04, 0, 0, 0, true)
    }
    batch(train)
    batch(station)
    const lights = []
    for (let j = 0; j < 44; j++) {
      const glow = part(scene, 'gem', j % 2 ? 0xffca5a : ivory, 0, 0, 0, 0.016, 0.037, 0.016, 0, 0, 0, true)
      lights.push(glow)
    }
    const cast = game.ps.map((p) => {
      const actor = this.units.get('p' + p.id)
      scene.add(actor.g)
      actor.g.visible = true
      const shadow = part(scene, 'circle', black, 0, 0.02, 0, 0.58, 0.32, 1, -PI / 2)
      shadow.material = shade
      return {
        actor,
        shadow,
        pose: {
          ...p,
          ground: true,
          showPose: true,
          swim: false,
          hp: p.max,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: 0,
          pitch: 0,
          buff: {},
          sliding: false,
          rope: null,
          resetPreview: true,
        },
      }
    })
    let start, prev
    this.finale = {
      draw: (now) => {
        start ??= now
        prev ??= now
        const t = (now - start) / 1000,
          dt = min(0.055, (now - prev) / 1000 || 1 / 60)
        prev = now
        camera.aspect = this.camera.aspect
        camera.updateProjectionMatrix()
        const n = cast.length
        const dist = max(4.18, (n * 0.99 + 0.53) / (0.352 * camera.aspect)) + 0.84 * Math.exp(-t * 0.68)
        camera.position.set(0.18 * sin(t * 0.28), 1.08 + 0.12 * Math.exp(-t), dist)
        camera.lookAt(0, 1.02, 0)
        sky.position.copy(camera.position)
        sky.material.uniforms.time.value = t
        train.position.set(17 - ((t * 3.25) % 71), 0, -7)
        for (const [j, m] of lights.entries()) {
          m.position.set(
            1.1 + sin(j * 31) * 4.8 + 0.35 * sin(t * 0.8 + j),
            ((j * 0.76 + t * (0.16 + 0.063 * sin(j))) % 4) - 0.48,
            cos(j * 7.7) * 3 - 1.5,
          )
          m.rotation.y = t * 2 + j
          m.rotation.z = sin(t + j)
        }
        for (const [j, { actor, shadow, pose }] of cast.entries()) {
          const offset = j - (n - 1) / 2
          const x = dist * camera.aspect * 0.119 + offset * 1.05,
            z = -abs(offset) * 0.29
          actor.g.position.set(x, 0, z)
          actor.g.rotation.y = PI - 0.12 + offset * 0.125 + 0.055 * sin(t * 0.55 + j)
          shadow.position.set(x, 0.018, z)
          actor.animate(pose, t + 1.4 * j, dt, true)
          pose.resetPreview = false
        }
        this.renderer.render(scene, camera)
      },
      dispose: () => {
        for (const obj of [train, station]) obj.children.forEach((m) => m.dispose())
        sky.geometry.dispose()
        sky.material.dispose()
      },
    }
  }
  celebrate(now) {
    this.finale?.draw(now)
  }
  closeCurtain() {
    this.finale?.dispose()
    this.finale = null
  }
  reset(d) {
    if (d !== this.stage) {
      this.stage = d
      if (this.env) {
        this.env.city.children.forEach((m) => m.dispose())
        this.env.key.shadow.dispose()
        this.env.leaves.geometry.dispose()
        this.env.leaves.material.dispose()
        this.env.dome.geometry.dispose()
        this.env.dome.material.dispose()
      }
      this.scene = new T.Scene()
      this.env = build(this.scene, d)
    }
    this.weather?.dispose()
    this.weather = null
    if (this.units) for (const u of this.units.values()) u.dispose?.()
    if (this.dynamic) this.scene.remove(this.dynamic)
    this.dynamic = new T.Group()
    this.scene.add(this.dynamic)
    this.units = new Map()
    this.boom = 4
    this.bank = 0
    this.playback = new Playback()
    this.labels.innerHTML = ''
    this.fx = []
  }
  update(game, p, reset = false) {
    if (reset) return
    this.playback.sync(game.time)
    this.weather ??= atmosphere(this.dynamic, game.mission.weather)
    let live = new Set(),
      g = this.dynamic
    const add = (id, f) => {
      live.add(id)
      if (!this.units.has(id)) {
        let u = f()
        this.units.set(id, u)
        g.add(u.g)
        if (u.body) {
          u.shadow = part(g, 'circle', 0x222030, 0, 0.04, 0, 1, 0.63, 1, -PI / 2, 0, 0, true)
          u.shadow.material = shade
          u.g.traverse((o) => {
            if (o.isMesh && !o.material.isMeshBasicMaterial && !o.material.transparent) o.castShadow = true
          })
          if (id !== 'p' + p.id) {
            u.el = document.createElement('span')
            this.labels.append(u.el)
          }
        }
      }
      return this.units.get(id)
    }
    for (let a of [...game.ps, ...game.ms]) {
      let ally = a.h !== undefined,
        id = (ally ? 'p' : 'm') + a.id
      const u = add(id, () => {
        let o = ally ? createHero(a.h) : createEnemy(a.type, bossRig[game.stage])
        o.g.position.copy(xyz(a))
        const trail = ally ? wake(g, heroes[a.h].color) : null
        return {
          ...o,
          body: true,
          track: new Track(),
          trail,
          dispose() {
            trail?.dispose()
            o.dispose?.()
          },
        }
      })
      if (!ally && (a.elite || a.type === 'boss') && !u.marker) {
        u.marker = part(
          u.g,
          'gem',
          a.elite ? 0xffb732 : 0xffe89c,
          0,
          a.elite ? 1.67 : 0.57,
          a.elite ? 0 : 0.88,
          0.33,
          0.47,
          0.33,
          0,
          0,
          0,
          true,
        )
      }
      u.data = a
      u.ally = ally
      u.target = xyz(a)
      if (a === p) {
        u.local ??= new LocalMotion()
        u.local.push(game.time, a)
      } else u.track.push(game.time, a)
      if (a === p && u.g.position.distanceToSquared(u.target) > 36) u.g.position.copy(u.target)
      if (u.el) {
        u.el.className = ally ? 'ally' : 'enemy'
        u.el.innerHTML =
          (ally
            ? a.hp
              ? heroes[a.h].name
              : 'REVIVE ' + Math.round(a.revive * 50) + '%'
            : a.elite
              ? 'ELITE'
              : '') +
          '<div class="bar"><i style="width:' +
          (100 * a.hp) / a.max +
          '%"></i></div>'
      }
      if (u.rope && !a.rope) {
        g.remove(u.rope, u.anchor)
        u.rope = null
      }
      if (a.rope && !u.rope) {
        u.rope = line(g, xyz(a).add(vec(0, 1.4, 0)), xyz(a.rope), 0.082, 0x68ffef)
        u.anchor = part(g, 'gem', 0x9affff, a.rope.x, a.rope.y, a.rope.z, 0.64, 1.5, 0.64, 0, 0, 0, true)
      }
    }
    for (const a of [...game.drops, ...game.mission.beacons]) {
      const beacon = !a.kind,
        c = beacon ? 0xffcf62 : drops[a.kind][1]
      const u = add((beacon ? 'signal' : 'loot') + a.id, () => {
        const g = new T.Group()
        ring(g, c, 0, 0, 0, a.tram ? 8 : a.hold ? 6 : beacon ? 4 : 1.15)
        part(
          g,
          'gem',
          c,
          0,
          beacon ? 3 : 1,
          0,
          beacon ? 1.7 : 0.73,
          beacon ? 2.7 : 1.05,
          beacon ? 1.7 : 0.73,
          0,
          0,
          0,
          true,
        )
        if (beacon) part(g, 'rod', c, 0, 10, 0, 0.19, 20, 0.19, 0, 0, 0, true)
        else if (a.kind === 'heal')
          for (const r of [0, PI / 2]) part(g, 'box', ivory, 0, 1, 0, 0.12, 0.89, 0.86, 0, 0, r, true)
        let carriage
        if (a.tram) {
          carriage = new T.Group()
          g.add(carriage)
          boxTram(carriage)
        }
        if (a.dive) part(g, 'gem', 0xffbd37, 0, -2.95, 0, 1.8, 1.8, 1.8, 0, 0, 0, true)
        if (a.seal)
          for (let j = 0; j < 3; j++) {
            const seal = ring(g, 0xffab48, 0, 2.4, 0, 2.3)
            seal.rotation.set(0.23, j * 1.047, 0)
          }
        if (beacon) {
          const el = document.createElement('span')
          el.className = 'signal'
          this.labels.append(el)
          return { g, el, beacon, carriage }
        }
        return { g }
      })
      u.g.position.set(a.x, Math.max(a.y, game.mission.water) + 0.14, a.z)
      if (u.carriage) u.carriage.visible = Math.hypot(a.x - p.x, a.z - p.z) > 2.65
      u.node = a
      u.g.rotation.y = a.tram ? 0 : game.time * 2.35
      u.g.children[1].position.y = (beacon ? 3 : 1) + 0.19 * sin(game.time * 4)
    }
    for (let a of game.bullets) {
      let u = add('b' + a.id, () => {
        let g = new T.Group()
        part(g, 'orb', 0xff253d, 0, 0, 0, 0.8, 0.8, 0.8, 0, 0, 0, true)
        part(g, 'gem', 0xffbd58, 0, 0, 0, 0.57, 1.22, 0.57, 0, 0, 0, true)
        return { g }
      })
      u.track ??= new Track()
      u.track.push(game.time, a)
    }
    for (let a of game.zones) {
      let u = add('z' + a.id, () => {
        let g = new T.Group()
        ring(g, a.c, 0, 0, 0, a.r)
        for (let j = 0; j < 16; j++)
          part(
            g,
            'cone',
            a.c,
            sin((j * PI) / 8) * a.r,
            0.22,
            cos((j * PI) / 8) * a.r,
            0.22,
            0.46,
            0.22,
            PI,
            0,
            0,
            true,
          )
        const disc = ['danger', 'acid', 'storm', 'nova'].includes(a.kind) ? warning(g, a.c) : null
        if (disc) g.children.at(-1).scale.setScalar(a.r)
        return { g, disc, dispose: () => disc?.dispose(), pulse: ring(g, a.c, 0, 0.025, 0, 1) }
      })
      u.g.position.set(a.x, max(this.ground(a) + 0.14, game.mission.water + 0.18, a.y + 0.1), a.z)
      if (u.disc) u.disc.uniforms.fill.value = 1 - a.ttl / a.max
      let r = a.r * (1 - a.ttl / a.max)
      u.pulse.scale.set(r, r, 1)
      if (a.kind === 'well') u.g.rotation.y += 0.1
    }
    for (let [id, u] of this.units)
      if (!live.has(id)) {
        u.dispose?.()
        this.units.delete(id)
        g.remove(u.g)
        if (u.shadow) g.remove(u.shadow)
        u.el?.remove()
        if (u.rope) g.remove(u.rope, u.anchor)
      }
    for (let e of game.events) this.effect(e, p.id)
  }
  ground(a) {
    for (let [x, z, w, l, h] of this.env.blocks) if (abs(a.x - x) < w / 2 && abs(a.z - z) < l / 2) return h
    return 0
  }
  effect(e, id) {
    const a = xyz(e),
      c = e.c,
      g = this.dynamic
    const fx = (m, life, fn) => this.fx.push({ m, life, t: 0, fn })
    if (e.t === 'splash' || e.t === 'phase' || e.t === 'break' || e.t === 'unlock') {
      for (let j = 0; j < 14; j++) {
        const angle = (j * TAU) / 14,
          range = e.r * (0.65 + 0.28 * sin(j * 71)),
          height = e.t === 'splash' ? 1.32 : 3.2
        const m = part(g, 'orb', c, 0, 0, 0, 0.12, 0.16, 0.12, 0, 0, 0, true)
        fx(m, 0.59, (t) => {
          m.position.set(
            e.x + sin(angle) * range * t,
            e.y + (e.t === 'splash' ? 1 : 0) + 4 * height * t * (1 - t),
            e.z + cos(angle) * range * t,
          )
          m.scale.setScalar((1 - t) * 0.24)
        })
      }
    }
    if (e.t === 'burst') {
      const flash = ring(g, c, e.x, e.y + 0.14, e.z, e.r)
      fx(flash, 0.47, (t) => {
        flash.scale.setScalar(e.r * (1 + 0.57 * t))
        flash.position.y = e.y + 0.14 + Math.sin(t * PI) * 1.6
      })
      for (let j = 0; j < 12; j++) {
        const angle = (j * TAU) / 12
        const bolt = part(g, 'cone', j % 3 ? c : ivory, e.x, e.y, e.z, 0.32, 1, 0.32, 0, angle, 0, true)
        fx(bolt, 0.38, (t) => {
          const h = (1 - t) ** 2 * (j % 3 ? 4 : 9)
          bolt.scale.set(0.38 * (1 - t), h, 0.38 * (1 - t))
          bolt.position.set(e.x + sin(angle) * t * e.r, e.y + h * 0.5, e.z + cos(angle) * t * e.r)
        })
      }
    }
    if (e.t === 'beam' || e.t === 'shot') {
      const shooter = e.t === 'shot' ? this.units.get('p' + e.id) : null
      if (shooter?.lead) {
        const left = (e.r === 4 || e.r === 3) && shooter.data.casts?.[0] % 2
        const origin = (left ? shooter.hand : shooter.lead).getWorldPosition(new T.Vector3())
        if (origin.distanceToSquared(a) < 5) a.copy(origin)
      }
      if (e.t === 'shot' && e.r === 5) return
      let m = line(g, a, xyz(e.b), e.t === 'beam' ? 0.16 : 0.074, c)
      fx(m, 0.13, (t) => (m.scale.x = m.scale.z = (1 - t) * (e.t === 'beam' ? 0.18 : 0.074)))
    }
    if (e.t === 'ring' || e.t === 'slash') {
      let m = ring(g, c, e.x, e.y + 0.26, e.z, 0.1)
      if (e.t === 'slash') m.rotation.x += 0.24
      fx(m, 0.34, (t) => {
        let s = e.r * (1 - (1 - t) ** 3)
        m.scale.set(s, s, 1)
      })
    }
    if ((e.t === 'hit' || e.t === 'critical') && id === e.id) {
      let el = document.createElement('span')
      el.className = 'number'
      el.textContent = e.t === 'critical' ? 'WEAK POINT' : e.n
      if (e.t === 'critical') {
        el.style.color = '#fbce64'
        a.y += 1.05
      }
      if (e.n >= 80) el.style.color = '#ffd35e'
      this.labels.append(el)
      let v = a.clone().add(vec(Math.random() * 1.2 - 0.6, e.r, 0))
      fx(el, 0.51, () => this.project(el, v))
    }
    if (e.t === 'kill' || e.t === 'hit') {
      for (let j = 0; j < (e.t === 'kill' ? 13 : 3); j++) {
        let v = vec(Math.random() - 0.5, Math.random() - 0.25, Math.random() - 0.5).multiplyScalar(
          e.t === 'kill' ? 6 : 2,
        )
        let m = part(g, 'gem', j % 2 ? c : ivory, e.x, e.y, e.z, 0.2, 0.2, 0.2, 0, 0, 0, true)
        fx(m, e.t === 'kill' ? 0.47 : 0.25, (t) => {
          m.position.copy(a).addScaledVector(v, t)
          m.position.y -= t * t * 1.4
          m.scale.setScalar((1 - t) * 0.3)
        })
      }
    }
  }
  project(el, v, arrows = false, label = '') {
    let q = v.clone().project(this.camera)
    let off = q.z > 1 || abs(q.x) > 1 || abs(q.y) > 1
    if (off && arrows) {
      let d = v.clone().applyMatrix4(this.camera.matrixWorldInverse)
      let angle = Math.atan2(d.z, d.x)
      el.style.left = 50 + 46 * cos(angle) + '%'
      el.style.top = 50 + 35 * sin(angle) + '%'
      el.innerHTML = '<b class="arrow" style="display:block;transform:rotate(' + angle + 'rad)">➤</b>'
    } else if (!off) {
      if (label && el.textContent !== label) el.textContent = label
      el.style.left = (q.x + 1) * 50 + '%'
      el.style.top = (1 - q.y) * 50 + '%'
    }
    el.hidden = off && !arrows
  }
  draw(t, game, p, yaw, pitch) {
    let dt = min(0.06, (t - (this.last || t - 16)) * 0.001),
      sec = t * 0.001
    this.last = t
    let main = this.units.get('p' + p.id)
    if (!main) return
    let cam = this.camera,
      f = cos(pitch),
      dir = vec(sin(yaw) * f, sin(pitch), -cos(yaw) * f)
    const when = this.playback.advance(dt)
    for (const u of this.units.values()) {
      if (u === main) {
        u.local.advance(u.g.position, dt)
        u.pose = { ...p, yaw, pitch }
      } else if (u.track) {
        u.pose = u.track.sample(when)
        u.g.position.copy(u.pose)
      }
    }
    let focus = main.g.position.clone().add(vec(cos(yaw) * 0.8, 1.85, sin(yaw) * 0.8))
    const velocity = Math.hypot(p.vx, p.vz)
    const bank = (p.vx * cos(yaw) + p.vz * sin(yaw)) / Math.max(14, velocity)
    this.bank = (this.bank || 0) + (bank - (this.bank || 0)) * (1 - Math.exp(-dt * 5))
    cam.fov += (65 + min(14, max(0, velocity - 8) * 0.62) - cam.fov) * (1 - Math.exp(-dt * 7))
    cam.updateProjectionMatrix()
    cam.position.copy(focus).addScaledVector(dir, -4)
    // Keep the camera in front of the nearest rooftop behind the player.
    for (let s = 0.2; s <= 4; s += 0.2) {
      let v = focus.clone().addScaledVector(dir, -s)
      if (this.ground(v) > v.y - 0.18) {
        cam.position.copy(focus).addScaledVector(dir, -s + 0.22)
        break
      }
    }
    // Ease the boom back out of a wall, while retracting immediately on contact.
    const reach = cam.position.distanceTo(focus)
    this.boom = min(reach, (this.boom ?? reach) + (reach - (this.boom ?? reach)) * (1 - Math.exp(-dt * 8)))
    cam.position.copy(focus).addScaledVector(dir, -this.boom)
    cam.lookAt(focus.clone().add(dir))
    cam.rotateZ(-this.bank * 0.043)
    cam.updateMatrixWorld()
    this.weather?.draw(sec, game.mission, p, dt, game.ps)
    this.env.dome.material.uniforms.time.value = sec
    this.env.leaves.material.uniforms.time.value = sec
    this.env.dome.position.copy(cam.position)
    for (let u of this.units.values()) {
      if (u.beacon) {
        const v = u.g.position
        const distance = Math.round(Math.hypot(v.x - p.x, v.z - p.z))
        const node = u.node
        const title = node.hold
          ? 'Hold ' + Math.floor(node.progress * 100) + '%'
          : node.tram
            ? 'Tram ' + Math.floor(node.progress * 100) + '%'
            : node.dive
              ? 'Dive · C'
              : node.seal
                ? 'Break seal'
                : 'Signal'
        this.project(u.el, v.clone().add(vec(0, 4.9, 0)), true, title + ' · ' + distance + ' m')
      }
      if (!u.body) continue
      let m = u.g,
        a = u.pose,
        v = m.position
      let r = a.r || 0.65
      u.shadow.position.set(v.x, this.ground(v) + 0.075, v.z)
      u.shadow.scale.set(r * 0.93, r * 0.69, 1)
      if (u.ally) {
        // Turn through the shortest arc while the reticle stays on the input ray.
        const lag = (u.facing ?? -a.yaw) + a.yaw
        u.facing =
          -a.yaw + Math.max(-0.21, Math.min(0.21, Math.atan2(sin(lag), cos(lag)) * Math.exp(-23 * dt)))
        m.rotation.y = u.facing
        m.visible = u !== main || cam.position.distanceTo(focus) > 1.3
        u.animate(a, sec, dt)
        u.trail.draw(v, a, cam, dt)
        if (u.rope) {
          const start = u.hand.getWorldPosition(new T.Vector3())
          const delta = u.anchor.position.clone().sub(start)
          u.rope.position.copy(start).addScaledVector(delta, 0.5)
          u.rope.scale.y = delta.length()
          u.rope.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
        }
      } else {
        const facing = a.yaw ?? Math.atan2(p.x - v.x, p.z - v.z)
        u.heading ??= facing
        u.heading += Math.atan2(sin(facing - u.heading), cos(facing - u.heading)) * (1 - Math.exp(-dt * 17))
        m.rotation.y = u.heading
        m.scale.setScalar(r)
        u.animate(a, sec, dt)
        let along = v.clone().sub(cam.position).dot(dir)
        m.visible = cam.position.distanceTo(v) > r * 1.45 && along > 1.7
        // Let the player see past enemies that get between the shoulder camera and the hero.
        const faded = along < 3.85
        if (faded !== u.faded) {
          u.faded = faded
          m.traverse((part) => {
            if (!part.isMesh) return
            let original = (part.userData.solid ??= part.material)
            if (!faded) {
              part.material = original
              return
            }
            let k = 'fade' + original.id
            if (!materials.has(k)) {
              let ghost = original.clone()
              ghost.transparent = true
              ghost.depthWrite = false
              ghost.opacity = 0.16
              materials.set(k, ghost)
            }
            part.material = materials.get(k)
          })
        }
      }
      if (u.el) this.project(u.el, v.clone().add(vec(0, u.ally ? 2.48 : r * 1.32, 0)), !u.ally)
    }
    this.fx = this.fx.filter((o) => {
      o.t += dt
      if (o.t > o.life) {
        if (o.m.isMesh) this.dynamic.remove(o.m)
        else o.m.remove()
        return false
      }
      o.fn(o.t / o.life)
      return true
    })
    this.renderer.render(this.scene, cam)
  }
}
