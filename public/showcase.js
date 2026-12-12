import { combatDemo } from './combat-demo.js'
import * as T from './three.module.js'
import { createHero } from './heroes.js'
import { createEnemy, mobNames } from './enemies.js'
import { heroes, bosses } from './data.js'
const names = [...heroes.map((h) => h.name), ...mobNames, ...bosses]
const types = ['imp', 'eye', 'brute', 'boss', 'boss', 'boss']
export function openShowcase(initial, close, action = false) {
  const host = document.getElementById('studio')
  host.hidden = false
  host.innerHTML =
    '<div class="modelStage"></div><div class="exhibit"><div class="meta">Duskline &nbsp; / &nbsp; Model gallery</div><div class="modelIndex"></div><h2></h2><div class="modelClass"></div><div class="row"><button class="outline" id="backward" aria-label="Previous model">←</button><button class="outline" id="forward" aria-label="Next model">→</button></div><div class="viewModes"><button id="portrait" class="outline">Portrait</button><button class="outline" id="demo"></button><button class="outline" id="combat">Combat</button></div><div class="moves"></div></div><button id="closeStudio" class="outline">Close &nbsp; ×</button><div class="hint">Drag to rotate &nbsp; / &nbsp; Scroll to zoom</div>'
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, Math.max(devicePixelRatio, 1.45)))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  host.querySelector('.modelStage').append(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 20)
  scene.add(new T.HemisphereLight(0xfff4eb, 0x917c92, 0.84))
  const sun = (c, x, y, z, v) => {
    const l = new T.DirectionalLight(c, v)
    l.position.set(x, y, z)
    scene.add(l)
    if (x === 4) {
      l.castShadow = true
      l.shadow.mapSize.set(1536, 1536)
      Object.assign(l.shadow.camera, { near: 1, far: 16, left: -2.2, right: 2.2, bottom: -1, top: 3 })
      l.shadow.camera.updateProjectionMatrix()
      l.shadow.normalBias = 0.0021
      l.shadow.bias = -0.000092
      l.shadow.radius = 3
    }
  }
  sun(0xffebd9, 4, 3.95, 4.2, 2.74)
  sun(0xaccaff, -3, 1, 2, 0.61)
  sun(0xffbc88, -2, 2, -4, 4.63)
  const platform = new T.Mesh(
    new T.CylinderGeometry(1.23, 1.26, 0.094, 80),
    new T.MeshPhongMaterial({ color: 0x292939 }),
  )
  platform.position.y = -0.047
  platform.receiveShadow = true
  scene.add(platform)
  for (let r of [1, 1.034, 1.222]) {
    const m = new T.Mesh(new T.TorusGeometry(r, 0.005, 6, 96), new T.MeshBasicMaterial({ color: 0xd6a962 }))
    m.rotation.x = Math.PI / 2
    m.position.y = 0.004
    scene.add(m)
  }
  const query = new URL(location.href).searchParams
  let skill = [1, 2, 3].includes(Number(query.get('skill'))) ? Number(query.get('skill')) : 0
  let portrait = query.get('portrait') === '1' && !skill
  let combat = query.get('combat') === '1' && !skill && !portrait,
    elapsed = 0,
    casts,
    zoomTarget = 1,
    framing = 0,
    resetPreview = false
  let i,
    actor,
    spin = 0,
    demo = action && !portrait && !skill && !combat,
    floatHeight = 0,
    drag = null,
    zoom = 1,
    then = 0,
    id
  const el = (k) => host.querySelector(k)
  function resize() {
    const w = canvas.parentElement.clientWidth,
      h = canvas.parentElement.clientHeight
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  function sync() {
    if (location.protocol !== 'file:') {
      const url = new URL(location.href)
      for (const k of ['portrait', 'action', 'skill', 'combat']) url.searchParams.delete(k)
      if (combat) url.searchParams.set('combat', 1)
      if (portrait) url.searchParams.set('portrait', 1)
      if (demo) url.searchParams.set('action', 1)
      if (skill) url.searchParams.set('skill', skill)
      url.hash = 'model-' + (i + 1)
      history.replaceState(null, '', url)
    }
    el('#combat').hidden = i >= 6
    el('#combat').setAttribute('aria-pressed', combat)
    el('#portrait').hidden = i >= 6
    el('#portrait').textContent = portrait ? 'Full body' : 'Portrait'
    el('#demo').textContent = demo ? 'Idle' : i < 6 ? 'Run' : 'Play action'
    el('#demo').setAttribute('aria-pressed', demo)
    el('#portrait').setAttribute('aria-pressed', portrait)
    el('.moves').replaceChildren()
    if (i < 6)
      for (let j = 1; j <= 3; j++) {
        const button = document.createElement('button')
        button.className = 'move'
        button.dataset.skill = j
        button.setAttribute('aria-pressed', j === skill)
        button.innerHTML = '<b>0' + j + '</b>' + heroes[i].kit[j][0] + '<span>▶</span>'
        button.onclick = () => select(false, false, j)
        el('.moves').append(button)
      }
    elapsed = 0
    resetPreview = true
    zoomTarget = combat
      ? i === 5
        ? 0.735
        : 0.813
      : portrait
        ? i === 0
          ? 3.25
          : 3.82
        : skill
          ? i === 5
            ? 0.715
            : i === 2
              ? 0.792
              : 0.862
          : 1
  }
  function select(face, run, k, chain = false) {
    combat = chain
    portrait = face
    demo = run
    skill = k
    sync()
  }
  function show(n) {
    if (actor) {
      actor.dispose?.()
      scene.remove(actor.g)
    }
    i = (n + 12) % 12
    if (i >= 6) {
      combat = false
      portrait = false
      skill = 0
    }
    casts = [0, 0, 0, 0, 0]
    actor = i < 6 ? createHero(i) : createEnemy(types[i - 6], i - 9)
    actor.g.traverse((obj) => {
      if (!obj.isMesh || obj.material.isMeshBasicMaterial || obj.material.transparent) return
      obj.castShadow = true
      obj.receiveShadow = true
    })
    scene.add(actor.g)
    spin = (i < 6 ? Math.PI : 0) - 0.42
    floatHeight = 0
    el('h2').style.fontSize = names[i].length > 9 ? 'min(5.3vw,10vh)' : ''
    el('h2').textContent = names[i]
    el('.modelClass').textContent =
      i < 6
        ? 'Hero   /   ' + heroes[i].role
        : i < 9
          ? 'Mob   /   ' + ['Melee', 'Ranged', 'Heavy'][i - 6]
          : 'Boss   /   Level ' + ['5 & 15', '10 & 20', '25'][i - 9]
    el('.modelIndex').textContent = String(i + 1).padStart(2, '0') + '    /    12'
    sync()
    zoom = zoomTarget
    framing = (skill || combat) && i === 5 ? 0.18 : 0
  }
  function draw(now) {
    const dt = Math.min(0.05, (now - then) * 0.001)
    then = now
    const t = now / 1000
    const hero = i < 6
    zoom += (zoomTarget - zoom) * (1 - Math.exp(-dt * 8))
    framing += (((skill || combat) && i === 5 ? 0.18 : 0) - framing) * (1 - Math.exp(-dt * 8))
    const start = 0.46
    const duration = combat ? 4.65 : i === 3 && skill === 3 ? 3.7 : i === 5 && skill === 3 ? 2.76 : 2.22
    const previous = elapsed
    elapsed += dt
    if (elapsed > duration) elapsed -= duration
    if (skill && previous < start && elapsed >= start) casts[skill]++
    const age = elapsed - start
    const leap =
      (skill === 1 && [1, 4].includes(i)) || (skill === 3 && [2, 4].includes(i)) || (skill === 2 && i === 4)
    const length = i === 2 ? 0.97 : i === 4 && skill === 2 ? 0.4 : 1.34
    const u = age / length
    const air = leap && u > 0 && u < 1
    const sprint = demo || (age >= 0 && age < 0.55 && ((skill === 1 && i === 2) || (skill === 3 && i === 4)))
    const a = {
      showPose: true,
      resetPreview,
      ground: !air,
      vx: 0,
      vy: air ? 20 * (1 - 2 * u) : 0,
      vz: sprint ? -9 : air ? -7 : 0,
      yaw: 0,
      pitch: 0,
      hp: 1,
      casts,
      shots: demo ? Math.floor(t * 1.8) : 0,
      buff: { hover: air && i === 1 },
      rope: air && i === 4 && skill === 1,
      cd: demo ? 1.7 - (t % 1.7) : 1,
    }
    const chainY = combat ? combatDemo(i, elapsed, previous, a) : 0
    actor.animate(a, t, dt, !demo && !skill && !combat)
    resetPreview = false
    actor.g.rotation.y = spin - a.yaw
    floatHeight = combat ? chainY : air ? (i === 2 ? 0.44 : 0.29) * 4 * u * (1 - u) : 0
    actor.g.position.y = hero ? floatHeight : 1.2
    const dist =
      ((i === 8 ? 5.1 : i >= 9 ? 5.45 : i === 2 ? 4.68 : hero ? 4.47 : 4.94) / zoom) *
      Math.max(1, 0.93 / camera.aspect)
    camera.position.set(0, 1.52 + (hero ? T.MathUtils.clamp(zoom - 1, 0, 1) * 0.44 : 0), dist)
    camera.lookAt(
      0,
      hero
        ? 1.09 +
            floatHeight * 0.69 +
            framing +
            (actor.g.scale.y * 1.603 - 1.09) * T.MathUtils.clamp((1 - 1 / zoom) * 1.4, 0, 1)
        : 1.13,
      0,
    )
    renderer.render(scene, camera)
    id = requestAnimationFrame(draw)
  }
  canvas.onpointerdown = (e) => {
    drag = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag != null) {
      spin += (e.clientX - drag) * 0.012
      drag = e.clientX
    }
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onwheel = (e) => {
    zoomTarget = Math.max(0.7, Math.min(i < 6 ? 5.1 : 1.8, zoomTarget - e.deltaY * 0.001))
  }
  el('#backward').onclick = () => show(i - 1)
  el('#forward').onclick = () => show(i + 1)
  el('#combat').onclick = () => select(false, false, 0, !combat)
  el('#demo').onclick = () => select(false, !demo, 0)
  el('#portrait').onclick = () => select(!portrait, false, 0)
  el('#closeStudio').onclick = close
  show(initial)
  resize()
  addEventListener('resize', resize)
  id = requestAnimationFrame(draw)
  return {
    show,
    next: (d) => show(i + d),
    dispose: () => {
      actor.dispose?.()
      cancelAnimationFrame(id)
      removeEventListener('resize', resize)
      renderer.dispose()
      renderer.forceContextLoss()
      host.innerHTML = ''
      host.hidden = true
    },
  }
}
