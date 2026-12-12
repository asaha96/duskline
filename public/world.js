import * as T from './three.module.js'
import { createHero } from './heroes.js'
import { createEnemy } from './enemies.js'
import { Playback, Track } from './motion.js'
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
    g.add(m)
  }
}
function build(scene, d) {
  let seed = 82 + d,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sky = [0xffb568, 0xe38080, 0x8684bb][d],
    haze = [0xe9a575, 0xc58495, 0x716896][d]
  scene.background = new T.Color(sky)
  scene.fog = new T.FogExp2(haze, 0.012)
  scene.add(new T.HemisphereLight([0xffede1, 0xffdfed, 0xb1c3ff][d], 0xb799a6, 1.75))
  const key = new T.DirectionalLight(0xffdb94, 2.65)
  key.position.set(-28, 38, -12)
  scene.add(key)
  const fill = new T.DirectionalLight(0xaacbff, 0.87)
  fill.position.set(6, 3, 7)
  scene.add(fill)
  const skyMat = new T.ShaderMaterial({
    depthWrite: false,
    side: T.BackSide,
    uniforms: {
      h: { value: new T.Color(haze) },
      top: { value: new T.Color([0x486383, 0x553e6b, 0x101941][d]) },
      light: { value: new T.Color([0xffcf85, 0xfeaa86, 0xa299e8][d]) },
    },
    vertexShader:
      'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v; uniform vec3 h,top,light;
  void main(){vec3 n=normalize(v);float s=distance(n,normalize(vec3(.46,.29,-1.)));
  vec3 c=mix(h,light,smoothstep(-.15,.18,n.y));c=mix(c,top,smoothstep(.1,.75,n.y));
  c+=.22*light*exp(-s*4.); c=mix(c,vec3(1.,.91,.62),1.-smoothstep(.123,.125,s));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`,
  })
  let dome = new T.Mesh(new T.SphereGeometry(400, 32, 20), skyMat)
  scene.add(dome)
  const city = new T.Group()
  scene.add(city)
  const box = (...args) => part(city, 'box', ...args)
  for (let j = 0; j < 112; j++) {
    let a = j * 2.4,
      rad = 57 + rand() * 82,
      x = sin(a) * rad,
      z = cos(a) * rad,
      w = 6 + rand() * 11
    let h = (rand() ** 2 * 47 + 2) * (rad / 110),
      c = pick([0x334153, 0x3c3746, 0x333141, 0x24334b, 0x433b49], rand)
    if (abs((a % TAU) - 2.71) < 0.22) h *= 0.29
    box(c, x, h / 2 - 25, z, w, h + 50, w)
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
  for (let j = 0; j < 4; j++) {
    let a = (j * PI) / 2,
      k = cos(a),
      s = sin(a),
      v = (i, y) => vec(i * k - 39 * s, y, i * s + 39 * k)
    for (let i = -36; i <= 36; i += 12) {
      let p = v(i, 0)
      box(ink, p.x, 1.3, p.z, 1.5, 2.6, 1.5)
      box(gold, p.x, 2.63, p.z, 1.7, 0.18, 1.7)
      part(city, 'gem', 0xffcd74, p.x, 3.25, p.z, 0.78, 1.3, 0.78, 0, 0, 0, true)
      if (i % 36 === 0) {
        box(ink, p.x, 7, p.z, 0.38, 15, 0.38)
        box(ink, p.x, 14, p.z, 3, 1, 1.5, 0, -a)
        if (i < 36)
          for (let l = 0; l < 16; l++)
            line(
              city,
              v(i + l * 2.25, 14 - sin((l * PI) / 16) * 4),
              v(i + (l + 1) * 2.25, 14 - sin(((l + 1) * PI) / 16) * 4),
              0.1,
              black,
              false,
            )
      }
    }
    for (let y of [0.4, 1]) line(city, v(-37, y), v(37, y), 0.18, ink, false)
  }
  const tile = [0x525667, 0x514857, 0x434562][d]
  box(ink, 0, -1.2, 0, 78, 2, 78)
  for (let x = -36; x <= 36; x += 4)
    for (let z = -36; z <= 36; z += 4) {
      box(pick([tile, tile, tile, tile + 0x040403, tile - 0x030303], rand), x, -0.16, z, 3.965, 0.32, 3.965)
    }
  for (let r of [4, 4.35, 10, 10.35, 35, 35.2]) ring(city, 0xb88951, 0, 0.028, 0, r)
  for (let j = 0; j < 32; j++) {
    let a = (j * TAU) / 32
    box(gold, sin(a) * 9.2, 0.026, cos(a) * 9.2, 0.24, 0.03, j % 4 ? 0.8 : 2.3, 0, a)
  }
  for (let k of [-1, 1])
    for (let v of [4.5, 4.86, 34, 34.3]) {
      box(gold, k * v, 0.03, 0, 0.105, 0.04, 76)
      box(gold, 0, 0.032, k * v, 76, 0.035, 0.105)
    }
  const { blocks, pads } = layout(d)
  for (let [x, z] of pads) {
    part(city, 'rod', ink, x, 0.06, z, 4.1, 0.18, 4.1)
    for (let r of [1, 1.36, 1.84]) ring(city, 0x5effe8, x, 0.16, z, r)
    for (let i of [-1, 1]) box(0x62ffed, x + i * 0.32, 0.18, z, 0.85, 0.05, 0.2, 0, -i * 0.65, 0, true)
  }
  for (let [x, z, w, l, h] of blocks) {
    box(0x27384a, x, h / 2, z, w, h, l)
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
  batch(city)
  return { city, dome, blocks, pads }
}
const pick = (a, rand) => a[Math.floor(rand() * a.length)]
export class World {
  constructor() {
    this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.canvas = this.renderer.domElement
    document.body.prepend(this.canvas)
    this.camera = new T.PerspectiveCamera(68, 1, 0.07, 700)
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
  reset(d) {
    if (d !== this.stage) {
      this.stage = d
      if (this.env) {
        this.env.city.children.forEach((m) => m.dispose())
        this.env.dome.geometry.dispose()
        this.env.dome.material.dispose()
      }
      this.scene = new T.Scene()
      this.env = build(this.scene, d)
    }
    if (this.units) for (const u of this.units.values()) u.dispose?.()
    if (this.dynamic) this.scene.remove(this.dynamic)
    this.dynamic = new T.Group()
    this.scene.add(this.dynamic)
    this.units = new Map()
    this.playback = new Playback()
    this.labels.innerHTML = ''
    this.fx = []
  }
  update(game, p, reset = false) {
    if (reset) return
    this.playback.sync(game.time)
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
        let o = ally ? createHero(a.h) : createEnemy(a.type, this.stage)
        o.g.position.copy(xyz(a))
        return { ...o, body: true, track: new Track() }
      })
      u.data = a
      u.ally = ally
      u.target = xyz(a)
      if (a !== p) u.track.push(game.time, a)
      if (a === p && u.g.position.distanceToSquared(u.target) > 36) u.g.position.copy(u.target)
      if (ally && a.hp > 0 && (a.buff.dash || a.buff.train || a.buff.wind || a.sliding || a.rope)) {
        for (let j of [-1, 1]) {
          let v = xyz(a).add(vec(j * 0.3, a.sliding ? 0.36 : 1.2, 0))
          let o = line(
            g,
            v,
            v.clone().add(vec(-a.vx * 0.09, -a.vy * 0.09, -a.vz * 0.09)),
            0.045,
            heroes[a.h].color,
          )
          this.fx.push({ m: o, t: 0, life: 0.19, fn: (t) => (o.scale.x = o.scale.z = 0.05 * (1 - t)) })
        }
      }
      if (u.el) {
        u.el.className = ally ? 'ally' : 'enemy'
        u.el.innerHTML =
          (ally ? (a.hp ? heroes[a.h].name : 'REVIVE ' + Math.round(a.revive * 50) + '%') : '') +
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
        return { g, pulse: ring(g, a.c, 0, 0.025, 0, 1) }
      })
      u.g.position.set(a.x, max(this.ground(a) + 0.1, a.y + 0.1), a.z)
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
    if (e.t === 'beam' || e.t === 'shot') {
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
    if (e.t === 'hit' && id === e.id) {
      let el = document.createElement('span')
      el.className = 'number'
      el.textContent = e.n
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
  project(el, v, arrows = false) {
    let q = v.clone().project(this.camera)
    let off = q.z > 1 || abs(q.x) > 1 || abs(q.y) > 1
    if (off && arrows) {
      let d = v.clone().applyMatrix4(this.camera.matrixWorldInverse)
      let angle = Math.atan2(d.z, d.x)
      el.style.left = 50 + 46 * cos(angle) + '%'
      el.style.top = 50 + 35 * sin(angle) + '%'
      el.innerHTML = '<b class="arrow" style="display:block;transform:rotate(' + angle + 'rad)">➤</b>'
    } else if (!off) {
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
        u.g.position.lerp(u.target, 1 - Math.exp(-dt * 42))
        u.pose = { ...p, yaw, pitch }
      } else if (u.track) {
        u.pose = u.track.sample(when)
        u.g.position.copy(u.pose)
      }
    }
    let focus = main.g.position.clone().add(vec(cos(yaw) * 0.8, 1.85, sin(yaw) * 0.8))
    cam.fov += (68 + min(10, max(0, Math.hypot(p.vx, p.vz) - 12) * 0.42) - cam.fov) * min(1, dt * 7)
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
    cam.lookAt(focus.clone().add(dir))
    cam.updateMatrixWorld()
    this.env.dome.position.copy(cam.position)
    for (let u of this.units.values()) {
      if (!u.body) continue
      let m = u.g,
        a = u.pose,
        v = m.position
      let r = a.r || 0.65
      u.shadow.position.set(v.x, this.ground(v) + 0.075, v.z)
      u.shadow.scale.set(r * 0.93, r * 0.69, 1)
      if (u.ally) {
        m.rotation.y = -a.yaw
        m.visible = u !== main || cam.position.distanceTo(focus) > 1.3
        u.animate(a, sec, dt)
        if (u.rope) {
          const start = u.hand.getWorldPosition(new T.Vector3())
          const delta = u.anchor.position.clone().sub(start)
          u.rope.position.copy(start).addScaledVector(delta, 0.5)
          u.rope.scale.y = delta.length()
          u.rope.quaternion.setFromUnitVectors(vec(0, 1, 0), delta.normalize())
        }
      } else {
        m.rotation.y = a.yaw ?? Math.atan2(p.x - v.x, p.z - v.z)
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
