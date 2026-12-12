// Portraits and the live hero selector use the exact scene objects from combat.
import * as T from './three.module.js'
import { createHero } from './heroes.js'
import { firmament } from './horizon.js'
import { heroes } from './data.js'

export function lineup(mount) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.035, 90)
  const key = new T.DirectionalLight(0xffdfae, 2.8)
  key.position.set(4, 5, 3)
  const cold = new T.DirectionalLight(0x91ceff, 1.09)
  cold.position.set(-4, 2, 1)
  const edge = new T.DirectionalLight(0xff9748, 4.3)
  edge.position.set(-3, 3, -2)
  scene.add(key, cold, edge, new T.HemisphereLight(0xfff2ef, 0xaba6bd, 1.27))
  const cast = heroes.map((_, h) => createHero(h))
  const portraits = []
  renderer.setSize(192, 192)
  const pose = {
    showPose: true,
    ground: true,
    vx: 0,
    vy: 0,
    vz: 0,
    pitch: 0,
    yaw: 0,
    hp: 1,
    shots: 0,
    buff: {},
  }
  for (const [index, actor] of cast.entries()) {
    scene.add(actor.g)
    scene.background = new T.Color(heroes[index].color).multiplyScalar(0.44)
    actor.animate(pose, index * 0.4, 0.016, true)
    actor.g.rotation.y = Math.PI - 0.42
    const level = actor.g.scale.y * 1.555
    camera.position.set(0, level + 0.071, actor.g.scale.y * 0.91)
    camera.lookAt(0, level + 0.014, 0)
    renderer.render(scene, camera)
    portraits.push(renderer.domElement.toDataURL())
    scene.remove(actor.g)
  }
  scene.background = null
  const backdrop = new T.Scene(),
    sky = firmament(backdrop, 0)
  const skyCamera = new T.PerspectiveCamera(53, 1, 0.07, 700)
  skyCamera.lookAt(0.32, 0.19, -1)
  backdrop.fog = new T.FogExp2(0xffc681, 0.018)
  const city = new T.Group(),
    boxes = new T.BoxGeometry(),
    cones = new T.ConeGeometry(0.7, 1, 8)
  const brass = new T.MeshBasicMaterial({ color: 0xffcb79 })
  const ink = new T.MeshLambertMaterial({ color: 0x243346 })
  backdrop.add(city, new T.HemisphereLight(0xf7eeff, 0x364062, 2.5))
  function tower(geo, mat, x, y, z, w, h, d) {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    city.add(m)
  }
  for (let j = 0; j < 40; j++) {
    const x = ((j % 20) - 8) * 6,
      z = -44 - (j % 3) * 13
    const h = 4 + 10 * Math.sin(j * 71.91) + Math.min(8, Math.abs(x) * 0.15)
    const w = 3.9 + Math.cos(j * 3.103)
    tower(boxes, ink, x, h - 22, z, w, 44, w)
    tower(boxes, brass, x, h, z, w + 0.1, 0.19, w + 0.1)
    tower(cones, ink, x, h + 3, z, w * 0.94, 6, w * 0.94)
    tower(boxes, brass, x, h + 5, z, 0.12, 8, 0.12)
    for (let i = -1; i <= 1; i++) tower(boxes, brass, x + i * w * 0.29, h - 4, z + w * 0.5, 0.07, 6, 0.12)
  }
  renderer.autoClear = false
  mount.append(renderer.domElement)
  function size() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = skyCamera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    skyCamera.updateProjectionMatrix()
  }
  size()
  addEventListener('resize', size)
  let target = 0,
    active,
    then = 0,
    turn = 0.45,
    mx = 0,
    my = 0
  addEventListener('pointermove', (e) => {
    mx = e.clientX / innerWidth - 0.5
    my = e.clientY / innerHeight - 0.5
  })
  function frame(now) {
    requestAnimationFrame(frame)
    if (mount.parentElement.hidden || !document.getElementById('studio').hidden || document.hidden) return
    const t = now * 0.001,
      dt = Math.min((now - then) * 0.001, 0.055)
    then = now
    const actor = cast[target]
    if (actor !== active) {
      if (active) scene.remove(active.g)
      active = actor
      scene.add(actor.g)
      turn = 0.76
    }
    turn += (0.7 - mx * 0.42 - turn) * (1 - Math.exp(-7 * dt))
    actor.g.rotation.y = Math.PI - turn
    actor.animate(pose, t, dt, true)
    actor.g.position.x = camera.aspect * 0.305
    const level = actor.g.scale.y * 1.182
    camera.position.set(0, level + 0.165 + my * 0.085, 3.55)
    camera.lookAt(0, level + 0.014, 0)
    sky.material.uniforms.time.value = t
    skyCamera.rotation.y = -0.32 - mx * 0.037
    renderer.clear()
    renderer.render(backdrop, skyCamera)
    renderer.clearDepth()
    renderer.render(scene, camera)
  }
  requestAnimationFrame(frame)
  return {
    portraits,
    choose(i) {
      target = i
    },
  }
}
