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
    '<div class="modelStage"></div><div class="exhibit"><div class="meta">Duskline &nbsp; / &nbsp; Model gallery</div><div class="modelIndex"></div><h2></h2><div class="modelClass"></div><div class="row"><button class="outline" id="backward" aria-label="Previous model">←</button><button class="outline" id="forward" aria-label="Next model">→</button></div><button class="gold" id="demo"></button></div><button id="closeStudio" class="outline">Close &nbsp; ×</button><div class="hint">Drag to rotate &nbsp; / &nbsp; Scroll to zoom</div>'
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, Math.max(devicePixelRatio, 1.45)))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  host.querySelector('.modelStage').append(canvas)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 20)
  scene.add(new T.HemisphereLight(0xfff5e4, 0x9c87a2, 1.16))
  const sun = (c, x, y, z, v) => {
    const l = new T.DirectionalLight(c, v)
    l.position.set(x, y, z)
    scene.add(l)
    if (x === 4) {
      l.castShadow = true
      l.shadow.mapSize.set(1536, 1536)
      Object.assign(l.shadow.camera, { near: 1, far: 16, left: -2.2, right: 2.2, bottom: -1, top: 3 })
      l.shadow.camera.updateProjectionMatrix()
      l.shadow.normalBias = 0.009
      l.shadow.bias = -0.00024
      l.shadow.radius = 3
    }
  }
  sun(0xffe6cb, 4, 6, 5, 2.45)
  sun(0xa1ceff, -3, 1, 2, 1.14)
  sun(0xff9961, -2, 3, -4, 3.3)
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
  let i,
    actor,
    spin = 0,
    demo = action,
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
  function show(n) {
    if (actor) {
      actor.dispose?.()
      scene.remove(actor.g)
    }
    i = (n + 12) % 12
    if (location.protocol !== 'file:') history.replaceState(null, '', '#model-' + (i + 1))
    actor = i < 6 ? createHero(i) : createEnemy(types[i - 6], i - 9)
    actor.g.traverse((obj) => {
      if (!obj.isMesh || obj.material.isMeshBasicMaterial) return
      obj.castShadow = true
      obj.receiveShadow = true
    })
    scene.add(actor.g)
    spin = (i < 6 ? Math.PI : 0) - 0.42
    zoom = 1
    el('h2').style.fontSize = names[i].length > 9 ? 'min(5.3vw,10vh)' : ''
    el('h2').textContent = names[i]
    el('.modelClass').textContent =
      i < 6
        ? 'Hero   /   ' + heroes[i].role
        : i < 9
          ? 'Mob   /   ' + ['Melee', 'Ranged', 'Heavy'][i - 6]
          : 'Boss   /   Wave ' + (i - 8) * 3
    el('.modelIndex').textContent = String(i + 1).padStart(2, '0') + '    /    12'
    el('#demo').textContent = demo ? 'Return to idle' : 'Play action'
  }
  function draw(now) {
    const dt = Math.min(0.05, (now - then) * 0.001)
    then = now
    const t = now / 1000
    const hero = i < 6
    const a = {
      showPose: true,
      vx: 0,
      vy: 0,
      vz: demo ? -9 : 0,
      yaw: 0,
      pitch: 0,
      hp: 1,
      shots: demo ? Math.floor(t * 1.8) : 0,
      buff: { hover: demo },
      rope: demo && i === 4,
      ground: !demo || ![1, 4].includes(i),
      cd: demo ? 1.7 - (t % 1.7) : 1,
    }
    actor.animate(a, t, dt, !demo)
    actor.g.rotation.y = spin
    floatHeight +=
      ((demo && (i === 1 || i === 4) ? 0.145 + 0.033 * Math.sin(t * 4) : 0) - floatHeight) *
      (1 - Math.exp(-dt * 10))
    actor.g.position.y = hero ? floatHeight : 1.2
    const dist =
      ((i === 8 ? 5.1 : i >= 9 ? 5.45 : i === 2 ? 4.68 : hero ? 4.47 : 4.94) / zoom) *
      Math.max(1, 0.93 / camera.aspect)
    camera.position.set(0, 1.52, dist)
    camera.lookAt(0, hero ? 1.09 + (zoom - 1) * 0.58 : 1.13, 0)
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
    zoom = Math.max(0.8, Math.min(i < 6 ? 2.1 : 1.8, zoom - e.deltaY * 0.001))
  }
  el('#backward').onclick = () => show(i - 1)
  el('#forward').onclick = () => show(i + 1)
  el('#demo').onclick = () => {
    demo = !demo
    el('#demo').textContent = demo ? 'Return to idle' : 'Play action'
  }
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
