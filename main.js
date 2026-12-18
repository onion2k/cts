import { newRun } from './statistics.js'
import { score, showRecords, setupControls } from './interface.js'
import { themePicker } from './themes.js'
import '@fontsource/caveat/latin-600.css'
import '@fontsource/rye/latin-400.css'
import {
  levels,
  wrap,
  diff,
  direction,
  gate,
  dialStep,
  combination,
  checkSlip,
} from './combination.js'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import './style.css'
import * as T from 'three'
import { skylight, depthPass } from './lighting.js'
import { light } from './metal.js'
import { soundscape } from './sound.js'
import { alignedAt, unlockTiming } from './mechanism.js'
import { steam } from './steam.js'
import { mechanism } from './safe.js'

const $ = (s) => document.querySelector(s)
let slots = [],
  level = levels[0],
  last = 0,
  winTimer
const dialog = $('#rules'),
  difficulty = $('#difficulty'),
  themesDialog = $('#themes')
const panels = [dialog, difficulty, themesDialog, $('#statistics')]
const menuOpen = () => panels.some((panel) => panel.open)
setupControls()
$('#stats').onclick = showRecords
const touch = matchMedia('(pointer:coarse)').matches
const low =
  (navigator.hardwareConcurrency || 8) <= 4 ||
  (navigator.deviceMemory || 8) <= 2
const canvas = document.createElement('canvas')
const context = canvas.getContext('webgl2', {
  antialias: !low,
  powerPreference: 'low-power',
})
if (!context) {
  $('#hint').textContent = 'Please enable WebGL 2 to play.'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context })
renderer.setClearColor(0x090b0e)
$('#door').append(renderer.domElement)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(40, 1, 100, 3200)
const depth = 1340
const pivot = new T.Vector3(0, 0, 156)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
document.fonts.load('600 26px "Barlow Condensed"').then(start, start)
function start() {
  const safe = mechanism(scene, low)
  const positionSteam = steam($('#door'), reduced)
  const contacts = depthPass(renderer, scene, camera)
  const castShadows = skylight(renderer, scene)
  let quality = low ? 0 : 2,
    scale,
    center
  function resize() {
    const w = innerWidth,
      h = innerHeight
    scale = Math.min(h * (h < 550 ? 0.00129 : 0.00122), w * 0.0018)
    center = h * 0.446
    camera.aspect = w / h
    camera.fov = (2 * Math.atan(h / (2 * scale * depth)) * 180) / Math.PI
    camera.setViewOffset(w, h, 0, h / 2 - center, w, h)
    safe.extra.visible = quality > 0
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [1.25, 1.5, 2][quality],
        Math.sqrt([780000, 1550000, 3600000][quality] / (w * h)),
      ),
    )
    renderer.setSize(w, h)
  }
  resize()
  let ringing = 0,
    listening = false,
    armed = null,
    noticeUntil = 0,
    unlockStart = null,
    stage = 0
  const scope = $('#scope')
  const tactile = $('#haptics')
  tactile.closest('label').hidden = typeof navigator.vibrate !== 'function'
  let lastPulse = -100
  function pulse(ms) {
    if (!tactile.checked || !navigator.vibrate || document.hidden) return
    const now = performance.now()
    if (typeof ms === 'number' && ms < 10 && now - lastPulse < 80) return
    lastPulse = now + (Array.isArray(ms) ? 110 : 0)
    navigator.vibrate(ms)
  }
  let audio,
    sound,
    muted = false
  function enable() {
    if (muted || !window.AudioContext) return
    if (!audio) {
      audio = new AudioContext()
      sound = soundscape(audio)
      mix()
      audio.onstatechange = () => {
        syncSound()
        wake()
      }
      syncSound()
    }
    if (
      audio.state === 'suspended' &&
      navigator.userActivation?.hasBeenActive !== false
    )
      audio.resume()
  }
  function mix() {
    sound?.mix(muted || document.hidden || menuOpen(), listening)
  }
  function setScope(active) {
    listening = active
    scope.checked = active
    document.body.classList.toggle('listening', active)
    if (active) {
      muted = false
      enable()
    }
    syncSound()
    mix()
    wake()
  }
  scope.onchange = () => setScope(scope.checked)
  scope.disabled = !window.AudioContext
  tactile.onchange = () => pulse(32)
  function syncSound() {
    const blocked = audio?.state === 'suspended'
    const btn = $('#sound')
    btn.classList.toggle('muted', muted || blocked)
    btn.title = muted || blocked ? 'Enable sound' : 'Mute sound'
    btn.setAttribute('aria-label', btn.title)
  }
  $('#sound').onclick = () => {
    muted = !(muted || audio?.state === 'suspended')
    if (!muted) {
      enable()
      sound?.catch()
    }
    if (muted && listening) setScope(false)
    syncSound()
    mix()
  }
  $('#help').onclick = () => dialog.showModal()
  $('#close').onclick = () => dialog.close()
  let value = 0,
    goal = 0,
    targets = [],
    found = 0,
    reverseTravel = 0,
    freeze = 0
  const hint = $('#hint b')
  let control = touch ? 'drag' : 'wheel'
  function cue(sign) {
    if (control === 'vertical') return sign > 0 ? 'Press ↓' : 'Press ↑'
    if (control === 'key') return sign > 0 ? 'Press →' : 'Press ←'
    if (control === 'drag') {
      const verb = touch ? 'Swipe' : 'Drag'
      return verb + (sign > 0 ? ' up' : ' down')
    }
    return sign > 0 ? 'Scroll down' : 'Scroll up'
  }
  if (touch)
    $('#hint svg').innerHTML = '<path d="M10 2v24M4 8l6-6 6 6M4 20l6 6 6-6"/>'
  function setUnlocking(active) {
    for (const btn of document.querySelectorAll('nav button:not(#sound)'))
      btn.disabled = active
  }
  let run
  function pauseRun() {
    run.pause(document.hidden || menuOpen(), performance.now())
  }
  function reset(retry = false) {
    run = newRun(level)
    clearTimeout(winTimer)
    ringing = 0
    unlockStart = armed = null
    noticeUntil = stage = 0
    setUnlocking(false)
    value = goal = found = reverseTravel = freeze = last = 0
    if (!retry) targets = combination(level)
    $('#level').textContent = level.name
    slots = targets.map(() => document.createElement('span'))
    $('#code').replaceChildren(...slots)
    slots[0].className = 'active'
    hint.textContent = cue(1) + ' to start'
  }
  $('#level').onclick = () => {
    for (const btn of difficulty.querySelectorAll('[data-level]'))
      btn.setAttribute('aria-pressed', levels[btn.dataset.level] === level)
    difficulty.showModal()
  }
  difficulty.onclick = (e) => {
    const choice = e.target.closest('[data-level]')
    if (!choice) return
    difficulty.close()
    if (level === levels[choice.dataset.level]) return
    level = levels[choice.dataset.level]
    replay()
  }
  reset()
  function capture(time, perfect) {
    run.capture(found, targets[found], goal)
    value = goal = Math.round(goal + diff(targets[found] - goal))
    const slot = slots[found++]
    slot.textContent = String(wrap(value)).padStart(2, '0')
    slot.className = perfect ? 'found perfect' : 'found'
    ringing = 0
    armed = null
    noticeUntil = 0
    sound?.catch()
    if (perfect) sound?.perfect()
    pulse(perfect ? [32, 35, 40] : 36)
    hint.classList.remove('ready')
    if (found < level.count) {
      slots[found].className = 'active'
      hint.textContent = 'Number set'
    } else {
      score(level, run.finish(performance.now()))
      const stars = slots.filter((slot) => slot.classList.contains('perfect')).length
      $('#stars').textContent = '★'.repeat(stars) + '☆'.repeat(level.count - stars)
      $('#stars').setAttribute('aria-label', stars + ' perfect turns out of ' + level.count)
      unlockStart = time
      setUnlocking(true)
      hint.textContent = 'Tumblers aligning'
      $('#result').textContent = slots.map((s) => s.textContent).join('  ·  ')
    }
  }
  function opening(time) {
    if (unlockStart === null) return 0
    const { open, slide } = unlockTiming(level.count)
    const elapsed = reduced.matches ? open : Math.min(open, time - unlockStart)
    if (document.body.classList.contains('won')) return elapsed
    if (elapsed >= open) {
      document.body.classList.add('won')
      setUnlocking(false)
      sound?.clunk()
      pulse(65)
      $('section').hidden = false
      winTimer = setTimeout(
        () => {
          $('#again').focus()
        },
        reduced.matches ? 350 : 1560,
      )
    } else if (elapsed >= slide && stage <= level.count) {
      hint.textContent = 'Bolts retracting'
      stage = level.count + 1
      sound?.retract()
    } else if (stage < level.count && elapsed >= alignedAt(stage)) {
      sound?.align()
      stage++
    }
    return elapsed
  }
  function slipped(time) {
    run.slip()
    slots[found].className = ''
    slots[found].textContent = ''
    const lost = slots[--found]
    lost.className = 'active'
    lost.textContent = ''
    armed = null
    reverseTravel = last = 0
    value = goal
    freeze = time + 250
    noticeUntil = time + 1550
    sound?.slip()
    pulse(75)
  }
  $('#again').onclick = () => replay()
  $('#retry').onclick = () => replay(true)
  function replay(retry = false) {
    $('section').hidden = true
    reset(retry)
    document.body.classList.remove('won')
    wake()
  }
  let idleTimer,
    lastBeat = -1,
    nextRelease = performance.now() + 8500
  let frame,
    lastTime = 0,
    slow = 0
  const pointer = new T.Vector2(),
    gaze = new T.Vector2()
  function wake() {
    clearTimeout(idleTimer)
    if (document.hidden) return
    if (!frame) {
      const now = performance.now()
      if (now - lastTime > 500) slow = 0
      lastTime = now
      frame = requestAnimationFrame(draw)
    }
  }
  function draw(time) {
    frame = 0
    const dt = Math.max(0, time - lastTime)
    lastTime = time
    // Count sustained slow frames, ignoring long gaps after the tab sleeps.
    if (dt > 35 && dt < 200) slow += dt
    else slow = Math.max(0, slow - 2 * dt)
    if (slow >= 1500 && quality > 0) {
      quality--
      slow = 0
      resize()
    }
    // Orbit the dial on a sphere, keeping its centre under the same screen point.
    gaze.lerp(pointer, 1 - Math.exp(-dt / 145))
    if (gaze.distanceToSquared(pointer) < 0.000001) gaze.copy(pointer)
    light.set(-290 + gaze.x * 115, 395 + gaze.y * 95)
    const yaw = reduced.matches ? 0 : 0.105 + gaze.x * 0.188
    const pitch = reduced.matches ? 0 : 0.048 + gaze.y * 0.129
    camera.position
      .setFromSphericalCoords(depth, Math.PI / 2 - pitch, yaw)
      .add(pivot)
    camera.lookAt(pivot)
    const notch = Math.round(value)
    const dragFactor =
      found === level.count
        ? 0
        : Math.max(0, 1 - Math.abs(diff(targets[found] - value)) / level.range)
    value += (goal - value) * (1 - Math.exp(-dt / (58 + 24 * dragFactor)))
    if (Math.abs(goal - value) < 0.005) value = goal
    const current = gate(level, found, last, goal, targets[found])
    const { distance, ready, perfect, turn: sign, backUp } = current
    const signal = perfect ? 2 : ready ? 1 : 0
    if (signal > ringing && !menuOpen()) {
      if (audio?.state === 'running') sound.ring(perfect)
      pulse(perfect ? 26 : 14)
    }
    ringing = signal
    if (found < level.count && Math.round(value) !== notch && !menuOpen()) {
      if (audio?.state === 'running' && !muted)
        sound.turn(distance, level, listening)
      if (!ready) pulse(5)
    }
    if (found < level.count) {
      const action = cue(sign)
      let tip = action + (last || found ? '' : ' to start')
      if (backUp) tip = action + ' to back up'
      else if (distance < level.range) tip = action + ' slowly'
      if (ready) {
        tip = action + ' to lock'
        if (perfect) tip = 'Perfect! ' + tip
        else if (current.canImprove) tip += ' · Keep going for ★'
      }
      if (listening) {
        tip = level === levels[0]
          ? 'Reverse on the ring'
          : cue(direction(found)) + ' · Reverse on the ring'
        if (audio?.state !== 'running') tip = 'Tap to enable sound'
      }
      if (time < noticeUntil && !ready && !backUp)
        tip = 'Tumbler slipped · ' + cue(direction(found))
      const mark = listening ? '' : perfect ? '★' : ready ? '↩' : ''
      const slot = slots[found]
      if (slot.textContent !== mark) slot.textContent = mark
      slot.classList.toggle('perfect', !listening && perfect)
      hint.classList.toggle('ready', ready && !listening)
      if (hint.textContent !== tip) hint.textContent = tip
    }
    const elapsed = opening(time)
    const ambient =
      theme === 'victorian' &&
      !reduced.matches &&
      !menuOpen() &&
      unlockStart === null
    if (ambient) {
      const beat = Math.floor(time / 690 + 0.5)
      if (beat !== lastBeat) {
        lastBeat = beat
        sound?.beat()
      }
      if (time >= nextRelease) {
        positionSteam.release(time)
        sound?.vent()
        nextRelease = time + 9500 + Math.random() * 5700
      }
    }
    safe.update(
      value,
      listening
        ? null
        : unlockStart !== null
          ? 1
          : Math.max(0, 1 - distance / level.range) ** 2,
      reduced.matches ? 0 : dt,
      quality,
      reduced.matches ? 0 : time,
      elapsed,
      level.count,
    )
    const shaded = theme === 'victorian' || theme === 'modern'
    castShadows(theme + value + ':' + elapsed, shaded ? quality : 0)
    contacts(shaded ? quality : 0)
    renderer.render(scene, camera)
    if (theme === 'victorian') positionSteam(camera)
    if (
      value !== goal ||
      !gaze.equals(pointer) ||
      time < freeze ||
      time < noticeUntil ||
      (unlockStart !== null && !document.body.classList.contains('won'))
    )
      frame = requestAnimationFrame(draw)
    else if (ambient) idleTimer = setTimeout(wake, quality === 0 ? 95 : 48)
  }
  function turn(delta, input = 'wheel') {
    if (
      !delta ||
      menuOpen() ||
      found === level.count ||
      performance.now() < freeze
    )
      return
    enable()
    const now = performance.now()
    run.start(now)
    control = input
    const key = input === 'vertical' || input === 'key'
    const sign = Math.sign(delta)
    if (last && sign !== last) {
      // Ignore a few pixels of finger jitter or trackpad bounce.
      reverseTravel = key ? 1 : reverseTravel + Math.abs(delta)
      if (reverseTravel < 0.35) return
      delta = sign * reverseTravel
      const current = gate(level, found, last, goal, targets[found])
      if (current.ready) {
        capture(now, current.perfect)
        if (found === level.count) {
          wake()
          return
        }
      }
    }
    reverseTravel = 0
    last = sign
    const before = goal
    goal = dialStep(level, before, delta, targets[found], key ? 'key' : input)
    run.move(before, goal, targets[found], found)
    armed = checkSlip(level, found, targets[found], before, goal, armed)
    if (armed === 'slip') slipped(now)
    wake()
  }
  addEventListener(
    'wheel',
    (e) => {
      if (menuOpen() || e.ctrlKey || found === level.count) return
      e.preventDefault()
      turn(
        Math.sign(e.deltaY) *
          Math.min(3, Math.abs(e.deltaY) * (e.deltaMode ? 0.95 : 0.027)),
      )
    },
    { passive: false },
  )
  addEventListener('keydown', (e) => {
    if (menuOpen()) return
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown'
      const delta = ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1
      turn(delta, vertical ? 'vertical' : 'key')
    }
  })
  let drag
  addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#sound')) enable()
    if (!e.target.closest('button,dialog')) drag = e.clientY
  })
  addEventListener('pointermove', (e) => {
    pointer.set(
      T.MathUtils.clamp((e.clientX / innerWidth) * 2 - 1, -1, 1),
      T.MathUtils.clamp((center - e.clientY) / (innerHeight * 0.5), -1, 1),
    )
    if (drag != null) {
      turn((drag - e.clientY) / 8, 'drag')
      drag = e.clientY
    }
    wake()
  })
  function recenter() {
    pointer.set(0, 0)
    wake()
  }
  document.documentElement.addEventListener('pointerleave', recenter)
  addEventListener('blur', recenter)
  document.addEventListener('visibilitychange', () => {
    pauseRun()
    mix()
    wake()
  })
  reduced.addEventListener('change', wake)
  addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') recenter()
    if (drag != null) enable()
  })
  for (const event of ['pointerup', 'pointercancel', 'blur'])
    addEventListener(event, () => (drag = null))
  addEventListener('resize', () => {
    resize()
    wake()
  })
  renderer.domElement.addEventListener('webglcontextrestored', wake)
  for (const panel of panels) {
    new MutationObserver(() => {
      pauseRun()
      mix()
      reverseTravel = 0
      wake()
    }).observe(panel, { attributes: true, attributeFilter: ['open'] })
  }
  let theme
  themePicker((name) => {
    theme = name
    safe.setTheme(name)
    renderer.setClearColor(name === 'xray' ? 0x020e13 : 0x090b0e)
    wake()
  })
  wake()
}
