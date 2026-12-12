import { dispatches } from './dialogue.js'
import { opening, endCredits } from './overture.js'
import { conductor } from './score.js'
import { levels, route, phases, isPower, drops, guardians, missionText, weatherNames } from './campaign.js'
import { lineup } from './lineup.js'
import { DRAFT_MS, heroes, keys, loot, items, fusions, districts } from './data.js'
import { icon } from './icons.js'
import { World } from './world.js'
import { openShowcase } from './showcase.js'
let gallery
function closeGallery() {
  gallery?.dispose()
  gallery = null
  if (location.hash.startsWith('#model-')) {
    const url = new URL(location.href)
    for (const k of ['portrait', 'action', 'skill', 'combat']) url.searchParams.delete(k)
    history.replaceState(null, '', url.pathname + url.search)
  }
}
document.getElementById('gallery').onclick = () => {
  gallery = openShowcase(h, closeGallery)
}
const offline = window.dusklineOffline
const p2p = window.DusklinePeer
const validCode = (c) => typeof c === 'string' && (p2p ? /^[A-HJ-NP-Z2-9]{10}$/ : /^\d{4}$/).test(c)
function enterRoom(join) {
  if (join !== null && !validCode(join)) return toast('Enter a valid room code.')
  if (!p2p) return send(join ? 'join' : 'host', { h, code: join })
  panel(join ? 'Joining room' : 'Opening room', 'Connecting to the squad…', 'connecting')
  sock?.close()
  try {
    connect(p2p.squad(join, h))
  } catch {
    connect()
    online()
    toast('Online play needs a browser with WebRTC support.')
  }
}
let models
try {
  models = lineup(document.getElementById('art'))
} catch (e) {
  console.error(e)
}
const $ = (id) => document.getElementById(id),
  btn = (a, label, g = 'outline') => '<button class="' + g + '" data-act="' + a + '">' + label + '</button>'
let h = 0,
  me,
  sock,
  room,
  view = 'menu',
  game,
  world,
  solo = false,
  paused = false,
  modal = '',
  code = new URL(location.href).searchParams.get('join')
let muted = localStorage.mute === 'true',
  sens = +(localStorage.sensitivity || 1),
  audio,
  score,
  finishAt = 0,
  input = {},
  yaw = 0,
  pitch = -0.12,
  toastTimer,
  bannerTimer,
  lastSend = 0
const send = (t, data = {}) =>
  sock?.readyState === 1 ? sock.send(JSON.stringify({ t, ...data })) : toast('Connecting to server…')
const mine = () => game?.ps.find((p) => p.id === me)
function toast(s) {
  $('toast').textContent = s
  $('toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2600)
}
function sound(freq = 270, duration = 0.1, vol = 0.04, end = 60, type = 'triangle') {
  if (muted || !audio) return
  let o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  o.type = type
  o.frequency.value = freq
  o.frequency.exponentialRampToValueAtTime(end, t + duration)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(g)
  g.connect(audio.destination)
  o.start()
  o.stop(t + duration)
}
let narration,
  voiceRequest = 0,
  voiceEnabled = localStorage.narration !== 'off'
function silence() {
  voiceRequest++
  narration?.stop()
  narration = null
}
async function speak(i) {
  silence()
  if (!audio || muted || !voiceEnabled || document.hidden) return
  const request = voiceRequest
  try {
    const data = Uint8Array.from(atob(dispatches[i]), (c) => c.charCodeAt(0))
    const buffer = await audio.decodeAudioData(data.buffer)
    if (request !== voiceRequest) return
    const src = audio.createBufferSource(),
      gain = audio.createGain()
    gain.gain.value = 0.63
    src.buffer = buffer
    src.connect(gain)
    gain.connect(audio.destination)
    src.start()
    narration = src
    src.onended = () => {
      if (narration === src) narration = null
    }
  } catch {
    /* Written dispatches remain available without an MP3 decoder. */
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) silence()
})
function unlock() {
  if (!audio) audio = new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  score ??= conductor(audio, () =>
    muted || document.hidden || paused
      ? 'mute'
      : view === 'won'
        ? 'credits'
        : view === 'lost'
          ? 'lost'
          : view === 'play'
            ? game.ms.some((m) => m.type === 'boss')
              ? 'boss'
              : 'chase'
            : ['draft', 'travel'].includes(view)
              ? 'bridge'
              : 'intro',
  )
}
function portrait(i) {
  return (
    '<span class="portrait">' +
    (models ? '<img alt="" src="' + models.portraits[i] + '">' : heroes[i].name) +
    '</span>'
  )
}
function skill(i, k, ingame = false) {
  let [name, desc, ic, cd] = heroes[i].kit[k]
  return (
    '<div class="skill" tabindex="0" ' +
    (ingame ? '' : 'role="button" data-demo="' + k + '" aria-label="Preview ' + name + '"') +
    '><div>' +
    icon(ic) +
    (ingame ? '<b id="cd' + k + '"></b>' : '') +
    '</div><label>' +
    keys[k] +
    '</label><div class="pop"><strong>' +
    name +
    (cd ? ' · ' + cd + 's' : '') +
    '</strong>' +
    desc +
    '</div></div>'
  )
}
function select(i) {
  h = (i + 6) % 6
  const a = heroes[h]
  models?.choose(h)
  $('info').innerHTML =
    '<div class="role">' +
    icon(a.kit[0][2]) +
    a.role +
    '<span></span><em>' +
    [1, 2, 3].map((j) => '<i class="' + (j <= a.difficulty ? 'lit' : '') + '"></i>').join('') +
    '</em><b>' +
    ['Easy', 'Medium', 'Hard'][a.difficulty - 1] +
    '</b></div><h1>' +
    a.name.toUpperCase() +
    '</h1><p>' +
    a.bio +
    '</p><div class="kit">' +
    keys.map((_, k) => skill(h, k)).join('') +
    '</div><div id="moveLabel">Click an ability to preview</div>'
  $('count').textContent = '0' + (h + 1) + ' / 06'
  document.querySelectorAll('.hero').forEach((b, i) => {
    b.classList.toggle('selected', h === i)
    b.setAttribute('aria-pressed', h === i)
  })
}
document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon)))
$('roster').innerHTML = heroes
  .map(
    (a, i) =>
      '<button data-hero="' + i + '" class="hero">' + portrait(i) + a.name.toUpperCase() + '</button>',
  )
  .join('')
$('sparks').innerHTML = Array.from(
  { length: 64 },
  () =>
    '<i style="left:' +
    Math.random() * 100 +
    '%;width:2px;height:4px;animation-duration:' +
    (6 + Math.random() * 9) +
    's;animation-delay:-' +
    Math.random() * 12 +
    's"></i>',
).join('')
select(0)
function openModelLink() {
  if (view !== 'menu' || modal) return
  const match = /^#model-(\d+)$/.exec(location.hash)
  const index = Number(match?.[1]) - 1
  if (index >= 0 && index < 12) {
    if (gallery) gallery.show(index)
    else
      gallery = openShowcase(index, closeGallery, new URL(location.href).searchParams.get('action') === '1')
  } else if (gallery) closeGallery()
}
openModelLink()
window.addEventListener('hashchange', openModelLink)
function toggleSound() {
  muted = !muted
  if (muted) silence()
  localStorage.mute = muted
  updateSound()
  sound()
}
function updateSound() {
  $('sound').innerHTML = icon(muted ? 'mute' : 'sound')
  if ($('audio')) $('audio').textContent = muted ? 'Sound off' : 'Sound on'
}
updateSound()
function panel(title, body, type, close = true) {
  modal = type
  $('overlay').hidden = false
  $('overlay').innerHTML =
    '<section class="panel">' +
    (close ? btn('close', icon('close'), 'close') : '') +
    '<div class="meta">Duskline</div><h2>' +
    title +
    '</h2>' +
    body +
    '</section>'
}
const controls =
  '<div class="rows">' +
  [
    ['W A S D', 'Move and steer in the air'],
    ['Mouse', 'Aim · hold left click to attack'],
    ['RMB / E / Q', 'Two skills and your ultimate'],
    ['Space', 'Hold to bunny hop · tap again to double jump'],
    ['Shift', 'Dash in any direction, even in midair'],
    ['C', 'Slide to carry speed · fast-fall in midair'],
    ['Tab / Esc', 'Inspect build / open menu'],
  ]
    .map(([a, b]) => '<div><b>' + a + '</b>' + b + '</div>')
    .join('') +
  '</div>'
$('guide').onclick = () =>
  panel(
    'How to play',
    'Cross five districts and 25 levels. Touch gold beams in relay runs, hunt marked elites, or survive until time expires. Defeat each guardian and its crew every fifth level. Stay near the tram to escort it. Hold gold circles to capture them. Dive with C and surface with Space. Swim through gold seals to break guardian shields. Eight upgrade stops give you five seconds each.' +
      controls +
      '<p>Hit a boss’s gold weak point for a critical. Green drops heal, amber doubles primary damage and purple doubles skill damage. Use glowing pads for height. Dodge red rings or jump over them. Stand within 5 m of a downed ally for 2 seconds to revive them.</p>' +
      btn('close', 'Got it', 'gold'),
    'guide',
  )
function prefs() {
  return (
    '<div class="row"><span>Look sensitivity</span><input aria-label="Look sensitivity" type="range" min=".2" max="2.5" step=".05" value="' +
    sens +
    '"><span id="value">' +
    sens.toFixed(2) +
    '</span></div><div class="row">' +
    btn('voice', voiceEnabled ? 'Voice on' : 'Voice off', 'outline') +
    btn('sound', muted ? 'Sound off' : 'Sound on', 'outline sound') +
    btn('full', 'Fullscreen') +
    '</div>'
  )
}
$('settings').onclick = () => panel('Settings', prefs(), 'settings')
$('sound').onclick = toggleSound
document.oninput = (e) => {
  if (e.target.type === 'range') {
    localStorage.sensitivity = sens = +e.target.value
    $('value').textContent = sens.toFixed(2)
  }
}
function online() {
  panel(
    'Play co-op',
    (p2p
      ? '<p>Invite up to three friends. Keep this tab open during the run. Players connect directly and may see each other’s IP addresses.</p>'
      : '<p>Share a room with up to three other players on this server.</p>') +
      btn('host', 'Create room', 'gold') +
      '<div class="row"><input id="code" maxlength="10" autocapitalize="characters" placeholder="Room code" aria-label="Room code">' +
      btn('join', 'Join room') +
      '</div>',
    'online',
  )
  if (code) $('code').value = code
  $('code').onkeydown = (e) => {
    if (e.key === 'Enter') enterRoom($('code').value.trim().toUpperCase())
  }
}
function lobby() {
  let host = room.players[0].id === me,
    invite = new URL(location.pathname, room.lan || location.origin)
  if (p2p) invite.searchParams.set('v', '6')
  invite.searchParams.set('join', room.code)
  panel(
    'Squad · ' + room.players.length + ' / 4',
    '<div class="rows">' +
      room.players
        .map(
          (p, i) =>
            '<div>' +
            portrait(p.h) +
            '<b>' +
            heroes[p.h].name +
            '</b>' +
            (p.id === me ? 'You ' : '') +
            (i === 0 ? ' · Host' : '') +
            '</div>',
        )
        .join('') +
      '</div><p>Choose your hero</p><div class="squadPick">' +
      heroes
        .map(
          (hero, i) =>
            '<button data-pick="' +
            i +
            '" aria-pressed="' +
            (h === i) +
            '">' +
            portrait(i) +
            hero.name +
            '</button>',
        )
        .join('') +
      '</div><p>Room <b>' +
      room.code +
      '</b>' +
      (host ? (p2p ? ' · Keep this tab open' : '') : ' · Waiting for host') +
      '</p><input id="invite" aria-label="Room link" readonly value="' +
      invite.href +
      '"><div class="row">' +
      btn('copy', 'Copy link') +
      (host ? btn('start', 'Start run', 'gold') : '') +
      '</div>',
    'lobby',
  )
}
function preview(k) {
  if (view !== 'menu' || modal || gallery) return
  unlock()
  models?.preview(k)
  document.querySelector('#info p').textContent = heroes[h].kit[k][1]
  $('moveLabel').textContent = heroes[h].kit[k][0] + '  /  ' + keys[k]
  document
    .querySelectorAll('[data-demo]')
    .forEach((el) => el.classList.toggle('previewing', Number(el.dataset.demo) === k))
  sound(215 + k * 85, 0.21, 0.039, 90)
}
function enter() {
  unlock()
  if (!$('introSound')?.dataset.started) speak(0)
  $('opening').hidden = true
  $('enterCity')?.blur()
  transition()
}
function transition() {
  $('crossfade').animate([{ opacity: 0.84 }, { opacity: 0 }], { duration: 690, easing: 'ease-out' })
}
function hide() {
  world?.closeCurtain()
  $('overlay').classList.remove('ending')
  modal = ''
  $('overlay').hidden = true
  $('overlay').innerHTML = ''
}
function lock() {
  if (!document.pointerLockElement) document.body.requestPointerLock?.()?.catch(() => {})
}
function resetInput() {
  input = {}
  if (view === 'play') sendInput()
}
function pause() {
  if (paused || view !== 'play') return
  silence()
  paused = true
  resetInput()
  document.exitPointerLock()
  if (solo) send('pause', { on: true })
  panel(
    solo ? 'Paused' : 'Run in progress',
    controls +
      prefs() +
      '<div class="row">' +
      btn('leave', 'Leave run') +
      btn('resume', 'Resume', 'gold') +
      '</div>',
    'pause',
    false,
  )
}
function resume() {
  hide()
  paused = false
  if (solo) send('pause', { on: false })
  lock()
}
function menu() {
  silence()
  if (p2p && (room || modal === 'connecting')) {
    sock.close()
    connect()
  } else send('leave')
  hide()
  view = 'menu'
  finishAt = 0
  paused = false
  game = room = null
  input = {}
  document.exitPointerLock()
  $('hud').hidden = true
  $('menu').hidden = false
  if (world) world.canvas.hidden = true
}
function ready() {
  try {
    world ??= new World()
    world.canvas.hidden = false
    lock()
    return true
  } catch (e) {
    toast('3D graphics unavailable. Enable WebGL 2 in your browser.')
    console.error(e)
    return false
  }
}
document.addEventListener('click', async (e) => {
  unlock()
  const demo = e.target.closest('[data-demo]')
  if (demo) {
    preview(+demo.dataset.demo)
    return
  }
  let el = e.target.closest('button')
  if (!el) {
    if (view === 'play' && !modal) lock()
    return
  }
  sound(430, 0.09, 0.035, 200)
  if (el.dataset.hero != null) {
    select(+el.dataset.hero)
    return
  }
  if (el.dataset.pick != null && room) send('select', { h: +el.dataset.pick })
  if (el.id === 'enterCity') {
    enter()
    return
  }
  if (el.id === 'introSound') {
    if (el.dataset.started || muted) toggleSound()
    if (!muted) speak(0)
    el.dataset.started = 1
    el.textContent = muted ? 'Enable music' : 'Mute music'
    return
  }
  const a = el.dataset.act
  if (a === 'close') {
    if (room || modal === 'connecting') menu()
    else hide()
  }
  if (a === 'online') {
    online()
  }
  if (a === 'voice') {
    voiceEnabled = !voiceEnabled
    localStorage.narration = voiceEnabled ? 'on' : 'off'
    el.textContent = voiceEnabled ? 'Voice on' : 'Voice off'
    if (!voiceEnabled) silence()
    else speak(0)
  }
  if (a === 'sound') {
    toggleSound()
    el.textContent = muted ? 'Sound off' : 'Sound on'
  }
  if (a === 'full') {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen().catch(() => {})
  }
  if (a === 'leave') menu()
  if (a === 'resume') resume()
  if (a === 'copy') {
    $('invite').select()
    try {
      await navigator.clipboard.writeText($('invite').value)
      toast('Invite link copied')
    } catch {
      if (document.execCommand('copy')) toast('Invite link copied')
    }
  }
  if (a === 'solo' || a === 'start') {
    if (sock.readyState === 1 && ready()) send(a, { h })
    else if (sock.readyState !== 1) toast('Reconnecting…')
  }
  if (a === 'host' || a === 'join') enterRoom(a === 'join' ? $('code').value.trim().toUpperCase() : null)
  if (el.dataset.loot) {
    send('pick', { key: el.dataset.loot })
    lock()
  }
})
function connect(channel) {
  const current = (sock =
    channel ||
    (offline
      ? offline.connect()
      : new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host)))
  sock.onclose = (reason) => {
    if (sock !== current) return
    if (p2p) {
      menu()
      online()
      toast(reason)
      return
    }
    if (view !== 'menu' || room) {
      menu()
      toast('Disconnected. Reconnecting…')
    }
    setTimeout(connect, 1500)
  }
  sock.onmessage = (e) => {
    if (sock !== current) return
    let m = e.parsed || JSON.parse(e.data)
    if (m.t === 'id') {
      me = m.id
      if (!p2p && code) enterRoom(code)
    }
    if (m.t === 'error') {
      if (code) {
        code = null
        online()
      }
      toast(m.msg)
    }
    if (m.t === 'room') {
      code = null
      $('coop').innerHTML = icon('party') + ' CO-OP'
      $('play').innerHTML = 'START RUN ' + icon('arrow')
      room = m
      const chosen = m.players.find((p) => p.id === me).h
      if (chosen !== h) select(chosen)
      lobby()
    }
    if (m.t === 'begin') {
      solo = m.solo
      game = null
      view = 'begin'
      paused = false
      hide()
      if (!ready()) menu()
    }
    if (m.t === 'state' && view !== 'menu') receive(m)
  }
}
if (offline && !p2p) $('coop').hidden = true
if (!validCode(code) || (offline && !p2p)) code = null
connect()
if (code) {
  closeGallery()
  history.replaceState(null, '', location.pathname)
  if (p2p) enterRoom(code)
} else if (!gallery && !new URL(location.href).searchParams.has('heroes')) opening()
let pickEnd = 0
function receive(m) {
  if (m.state === 'draft') pickEnd = performance.now() + m.draftMs
  const old = game
  game = m
  if (!mine()) return
  if (view !== m.state || old?.wave !== m.wave) {
    view = m.state
    paused = false
    input = {}
    hide()
    if (view === 'play') {
      yaw = 0
      pitch = -0.12
      $('menu').hidden = true
      $('hud').hidden = false
      finishAt = 0
      for (const anim of world.canvas.getAnimations()) anim.cancel()
      transition()
      world.reset(m.district)
      $('powers').innerHTML =
        keys.map((_, i) => skill(h, i, true)).join('') +
        '<div class="skill"><div>' +
        icon('dash') +
        '<b id="cd4"></b></div><label>SHIFT</label></div>'
      $('bag').innerHTML = Object.entries(mine().items)
        .map(([k, v]) => '<span>' + icon(loot(k, h)[2]) + ' ×' + v + '</span>')
        .join('')
      $('banner').innerHTML =
        '<small>' +
        districts[m.district] +
        ' · ' +
        m.wave +
        ' / 25</small>' +
        levels[m.wave - 1][0] +
        '<small>' +
        missionText[m.mission.mode] +
        '</small>'
      let unlocked = combos(mine()).find(
        (pair) =>
          !old?.ps.find((p) => p.id === me)?.items[pair[0]] ||
          !old?.ps.find((p) => p.id === me)?.items[pair[1]],
      )
      if (unlocked) $('banner').innerHTML += '<small>✦ ' + unlocked[2] + ' activated</small>'
      if (mine().autoPick) {
        $('banner').innerHTML += '<small>Auto-picked · ' + loot(mine().autoPick, h)[0] + '</small>'
        lock()
      }
      const radio = $('radio')
      radio.textContent = m.mission.zombie
        ? 'The dead are back on the tracks. Finish them before the signal repeats.'
        : levels[m.wave - 1][3]
      speak(m.mission.zombie ? 27 : m.wave)
      radio.animate(
        [{ opacity: 0 }, { offset: 0.14, opacity: 1 }, { offset: 0.83, opacity: 1 }, { opacity: 0 }],
        { duration: 4250 },
      )
      clearTimeout(bannerTimer)
      bannerTimer = setTimeout(() => ($('banner').textContent = ''), 2310)
      world.update(m, mine(), true)
      sound(120, 0.6, 0.05, 360)
    } else if (view === 'travel') {
      $('hud').hidden = true
      $('overlay').hidden = false
      modal = 'travel'
      $('overlay').innerHTML =
        '<section class="departure"><div class="letter">' +
        districts[m.district] +
        ' &nbsp; / &nbsp; ' +
        m.wave +
        ' cleared</div><div class="rail"></div><h2>' +
        districts[route[m.wave]] +
        '</h2><strong>Next stop &nbsp; · &nbsp; ' +
        levels[m.wave][0] +
        '</strong><p>' +
        levels[m.wave][3] +
        '</p></section>'
      sound(340, 0.48, 0.045, 670)
    } else {
      document.exitPointerLock()
      $('hud').hidden = true
      if (view === 'draft') draft()
      else {
        world.update(m, mine())
        if (view === 'lost') speak(30)
        finishAt = performance.now() + (view === 'lost' ? 1550 : 920)
        world.canvas.animate(
          [
            { filter: 'none' },
            { filter: view === 'lost' ? 'grayscale(1) brightness(.36)' : 'brightness(1.46)' },
          ],
          { duration: view === 'lost' ? 1550 : 920, fill: 'forwards' },
        )
      }
    }
  }
  if (view === 'play') {
    world.update(m, mine())
    hud()
    for (let e of m.events) {
      if (e.id === me && e.t === 'shot') sound(160 + e.r * 20, 0.14, 0.085, 32, 'sawtooth')
      if (e.id === me && e.t === 'hit') {
        sound(850, 0.052, 0.022, 210)
        $('cross').classList.add('hit')
        setTimeout(() => $('cross').classList.remove('hit'), 100)
      }
      if (e.id === me && e.t === 'hurt') {
        sound(90, 0.3, 0.13, 25, 'square')
        $('vignette').animate([{ opacity: 1 }, { opacity: 0 }], 480)
      }
      if (drops[e.t] && e.id === me) toast(drops[e.t][0] + (e.t === 'heal' ? ' · +32% HP' : ' · 5s'))
      if (e.t === 'phase') {
        speak(e.n === 1 ? 28 : 29)
        toast('Phase ' + (e.n + 1) + ' · ' + phases[m.stage][e.n] + ' · Touch the gold seals')
        sound(96, 0.88, 0.085, 280)
      }
      if (e.t === 'break') {
        toast('Shield broken · Aim for gold')
        sound(640, 0.47, 0.055, 125)
      }
      if (e.t === 'drown' && e.id === me) sound(83, 0.23, 0.044, 42)
      if (e.t === 'splash') sound(164, 0.23, 0.026, 53)
      if (e.t === 'kill') sound(380, 0.22, 0.035, 920)
      if (e.t === 'ring' && e.r > 6) sound(110, 0.32, 0.052, 25)
    }
  } else if (view === 'draft' && !mine().choice && modal !== 'waiting') {
    panel('Pick locked in', 'Waiting for your squad…' + countdown(), 'waiting', false)
  } else if (!finishAt && ['won', 'lost'].includes(view) && old?.ps.length !== m.ps.length) summary()
}
function countdown() {
  return '<div id="pickTimer"><div><span id="pickLabel"></span><strong id="seconds"></strong></div><div class="track"><div id="remaining"></div></div></div>'
}
function updateClock(t) {
  if (!$('pickTimer')) return
  const left = Math.max(0, Math.min(DRAFT_MS, pickEnd - t))
  $('seconds').textContent = (Math.ceil(left / 100) / 10).toFixed(1) + 's'
  $('remaining').style.transform = 'scaleX(' + left / DRAFT_MS + ')'
  $('pickTimer').classList.toggle('urgent', left < 3000)
  $('pickLabel').textContent = mine().choice
    ? 'Auto-pick   /   ' + loot(mine().choice[0], h)[0]
    : 'Next level in'
}
function draft() {
  const p = mine(),
    special = isPower(game.wave)
  modal = 'draft'
  $('overlay').hidden = false
  $('overlay').innerHTML =
    '<div class="draft"><div class="route" aria-hidden="true">' +
    levels
      .map((_, i) => '<i class="' + (i < game.wave ? 'lit' : i === game.wave ? 'next' : '') + '"></i>')
      .join('') +
    '</div><div class="meta">Level ' +
    game.wave +
    ' cleared &nbsp; / &nbsp; Next · ' +
    levels[game.wave][0] +
    '</div><p class="dispatch">' +
    levels[game.wave][3] +
    '</p><h2>Choose a ' +
    (special ? 'power' : 'relic') +
    '</h2>' +
    countdown() +
    '<div class="row">' +
    p.choice
      .map((k, j) => {
        let [name, desc, ic, cap = 1] = loot(k, h),
          stack = p.items[k] || 0
        const pair = fusions.find(([a, b]) => !stack && ((a === k && p.items[b]) || (b === k && p.items[a])))
        return (
          '<button class="card" data-loot="' +
          k +
          '"><small>' +
          (k === 'power'
            ? heroes[h].name + ' exclusive'
            : special
              ? 'Legendary'
              : stack
                ? 'Stack ' + stack + ' → ' + (stack + 1)
                : 'New relic') +
          '</small>' +
          icon(ic) +
          '<strong>' +
          name +
          '</strong><p>' +
          desc +
          (pair ? '<em>✦ ' + pair[2] + '</em>' + pair[3] : '') +
          '</p><span>[' +
          (j + 1) +
          '] &nbsp; TAKE</span></button>'
        )
      })
      .join('') +
    '</div><p>Pick now to start sooner. Unclaimed upgrades default to the first card.</p></div>'
}
function summary() {
  let p = mine()
  if (view === 'won') {
    if (modal !== 'summary') speak(26)
    world.curtain(game)
    modal = 'summary'
    $('overlay').hidden = false
    $('overlay').classList.add('ending')
    $('overlay').innerHTML =
      endCredits(game, heroes) +
      '<div class="endButtons">' +
      btn('leave', 'Heroes') +
      (game.ps[0].id === me ? btn('start', 'Run again', 'gold') : '') +
      '</div>'
    return
  }
  panel(
    view === 'won' ? 'Dawn breaks' : 'Run ended',
    '<p>' +
      heroes[h].name +
      ' · Level ' +
      game.wave +
      ' / 25 · ' +
      clock(game.time) +
      '</p><div class="rows"><div><b>Eliminations</b>' +
      p.kills +
      '</div><div><b>Damage</b>' +
      Math.round(p.damage).toLocaleString() +
      '</div><div><b>Relics</b>' +
      inventory(p) +
      '</div></div><div class="row">' +
      btn('leave', 'Heroes') +
      (game.ps[0].id === me ? btn('start', 'Run again', 'gold') : 'Waiting for host') +
      '</div>',
    'summary',
    false,
  )
}
const combos = (p) => fusions.filter(([a, b]) => p.items[a] && p.items[b])
const inventory = (p) =>
  Object.entries(p.items)
    .map(([k, n]) => loot(k, h)[0] + ' ×' + n)
    .join(' · ') || 'None'
const clock = (t) => [Math.floor(t / 60), Math.floor(t % 60)].map((x) => ('0' + x).slice(-2)).join(':')
function hud() {
  let p = mine(),
    g = game,
    d = g.stage,
    boss = g.ms.find((m) => m.type === 'boss')
  const bar = (a) => '<div class="bar"><i style="width:' + (100 * a.hp) / a.max + '%"></i></div>'
  const q = g.mission
  $('hud').classList.toggle('undersea', !!p.submerged)
  $('air').textContent = p.submerged
    ? 'Submerged · −' + Math.round(8 + Math.min(12, p.depthTime * 2.4)) + ' HP/s · Hold Space to surface'
    : ''
  const detail =
    q.mode === 'escort'
      ? (q.beacons[0]?.moving ? 'Moving ' : 'Waiting ') +
        Math.round(100 * (q.beacons[0]?.progress || 0)) +
        '%'
      : q.mode === 'capture'
        ? 2 - q.beacons.length + ' / 2 stations'
        : q.mode === 'salvage'
          ? 'Recover the key'
          : q.mode === 'relay'
            ? 3 - q.beacons.length + ' / 3 signals'
            : q.mode === 'survive'
              ? Math.ceil(q.remaining) + 's left'
              : q.mode === 'hunt'
                ? g.ms.filter((m) => m.elite).length + ' elites left'
                : g.ms.length + g.left + ' hostiles'
  $('wave').innerHTML =
    '<small>' +
    districts[g.district] +
    '</small>LEVEL ' +
    String(g.wave).padStart(2, '0') +
    ' / 25 · ' +
    clock(g.time) +
    '<div>' +
    missionText[q.mode] +
    ' · ' +
    detail +
    '</div>' +
    (q.weather ? '<div class="weather">' + weatherNames[q.weather] + '</div>' : '') +
    (q.zombie
      ? '<div class="weather">+50% boss HP · ' +
        (q.window > 0 ? Math.ceil(q.window) + 's until revival roll' : '90s after first kill') +
        '</div>'
      : '') +
    ['fury', 'focus']
      .filter((k) => p.buff[k] > 0)
      .map((k) => '<div class="weather">' + drops[k][0] + ' · ' + Math.ceil(p.buff[k]) + 's</div>')
      .join('')
  $('boss').innerHTML = boss
    ? guardians[d] +
      ' &nbsp; / &nbsp; ' +
      ['I', 'II', 'III'][boss.phase] +
      ' · ' +
      phases[d][boss.phase] +
      bar(boss) +
      '<small>' +
      (boss.shield
        ? 'Shielded · Touch ' + q.beacons.length + ' gold seal' + (q.beacons.length === 1 ? '' : 's')
        : ['Aim for gold', 'Dodge the sweeping lanes', 'Find the opening in the ring'][boss.phase]) +
      '</small>'
    : ''
  $('team').innerHTML = g.ps
    .filter((a) => a !== p)
    .map((a) => '<div>' + heroes[a.h].name + (a.hp ? '' : ' · DOWN') + bar(a) + '</div>')
    .join('')
  if ($('stats').dataset.hero !== String(h)) {
    $('stats').dataset.hero = h
    $('stats').innerHTML =
      portrait(h) +
      '<div>' +
      heroes[h].name +
      ' &nbsp; <small id="health"></small><div class="bar"><i id="life"></i></div></div>'
  }
  $('health').textContent = Math.ceil(p.hp) + ' / ' + p.max
  $('life').style.width = (100 * p.hp) / p.max + '%'
  p.cd.forEach((t, i) => {
    $('cd' + i).textContent = t > 0.08 && i ? (t > 1 ? Math.ceil(t) : t.toFixed(1)) : ''
  })
  $('velocity').innerHTML =
    Math.round(Math.hypot(p.vx, p.vz)) +
    ' M/S <small>' +
    Object.keys(p.buff)
      .filter((k) => p.buff[k] && ['guard', 'hover', 'wind', 'parry', 'inv', 'storm', 'swing'].includes(k))
      .join(' ') +
    '</small>'
  $('tip').textContent =
    p.hp <= 0
      ? 'DOWNED · An ally can revive you nearby'
      : !document.pointerLockElement
        ? 'Click to capture mouse'
        : g.ps.some((q) => q.revive)
          ? 'Reviving ally…'
          : g.time < 9
            ? 'WASD  Move    /    Space  Hop    /    Shift  Dash    /    Esc  Menu'
            : ''
}
function sendInput() {
  if (view === 'play') send('input', { ...input, yaw, pitch })
}
const mapping = {
  KeyW: 'w',
  KeyA: 'a',
  KeyS: 's',
  KeyD: 'd',
  KeyE: 2,
  KeyQ: 3,
  KeyC: 'slide',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  Space: 'jump',
}
function key(e, on) {
  if (e.repeat) return
  if (!$('opening').hidden) {
    if (on && ['Enter', 'Space'].includes(e.code) && e.target.id !== 'introSound') {
      e.preventDefault()
      enter()
    }
    return
  }
  if (gallery) {
    if (on && e.code === 'Escape') closeGallery()
    if (on && e.code === 'ArrowRight') gallery.next(1)
    if (on && e.code === 'ArrowLeft') gallery.next(-1)
    return
  }
  if (on && e.code === 'Escape') {
    if (view === 'play') paused ? resume() : pause()
    else if (modal === 'lobby' || modal === 'connecting') menu()
    else if (view === 'menu') hide()
    return
  }
  if (view === 'menu' && !modal && on) {
    if (e.target.dataset?.demo != null && ['Space', 'Enter'].includes(e.code)) {
      e.preventDefault()
      preview(+e.target.dataset.demo)
      return
    }
    if (e.code === 'KeyE' || e.code === 'KeyQ') preview(e.code === 'KeyE' ? 2 : 3)
    if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') select(h + (e.code === 'ArrowRight' ? 1 : -1))
    if (+e.key >= 1 && +e.key <= 6) select(+e.key - 1)
  }
  if (view === 'draft' && on && +e.key > 0 && +e.key < 4)
    document.querySelectorAll('.card')[+e.key - 1]?.click()
  if (view !== 'play' || paused) return
  if (e.code === 'Tab') {
    e.preventDefault()
    if (on) {
      let p = mine()
      panel(
        'Loadout',
        '<p>' +
          inventory(p) +
          '</p><div class="rows">' +
          Object.keys(p.items)
            .map((k) => '<div><b>' + loot(k, h)[0] + '</b>' + loot(k, h)[1] + '</div>')
            .join('') +
          combos(p)
            .map((pair) => '<div><b>✦ ' + pair[2] + '</b>' + pair[3] + '</div>')
            .join('') +
          '</div>',
        'inventory',
        false,
      )
    } else hide()
  }
  if (mapping[e.code]) {
    e.preventDefault()
    input[mapping[e.code]] = on
    sendInput()
  }
}
document.onkeydown = (e) => key(e, true)
document.onkeyup = (e) => key(e, false)
document.oncontextmenu = (e) => e.preventDefault()
document.onmousemove = (e) => {
  if (view === 'play' && !paused && (document.pointerLockElement || e.buttons)) {
    yaw += e.movementX * 0.0023 * sens
    pitch = Math.max(-1.38, Math.min(1.38, pitch - e.movementY * 0.0023 * sens))
  }
}
function mouse(e, on) {
  if (view === 'play' && !paused && (!on || !e.target.closest('button'))) {
    input[e.button === 2 ? 1 : 'fire'] = on
    sendInput()
  }
}
document.onmousedown = (e) => mouse(e, true)
document.onmouseup = (e) => mouse(e, false)
document.onpointerlockchange = () => {
  if (view === 'play' && !document.pointerLockElement && !paused) pause()
}
window.onblur = () => {
  if (view === 'play') pause()
}
function frame(t) {
  requestAnimationFrame(frame)
  if (finishAt && ['won', 'lost'].includes(view)) {
    world.draw(t, game, mine(), yaw, pitch)
    if (t >= finishAt) {
      finishAt = 0
      summary()
    }
    return
  }
  if (view === 'won' && modal === 'summary') world.celebrate(t)
  if (view === 'draft') updateClock(t)
  if (view !== 'play' || paused) return
  if (t - lastSend > 26) {
    sendInput()
    lastSend = t
  }
  world.draw(t, game, mine(), yaw, pitch)
}
requestAnimationFrame(frame)
