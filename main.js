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
  aligned,
  combination,
  resistedTurn,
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
  let ringing = false,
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
    if (ms < 10 && now - lastPulse < 80) return
    lastPulse = now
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
    hold = 0,
    freeze = 0
  const hint = $('#hint b')
  const instruction = touch
    ? 'Swipe up or down to turn the dial'
    : 'Scroll to turn the dial'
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
  function reset() {
    run = newRun(level)
    clearTimeout(winTimer)
    ringing = false
    unlockStart = armed = null
    noticeUntil = stage = 0
    setUnlocking(false)
    value = goal = found = hold = freeze = last = 0
    targets = combination(level)
    $('#level').textContent = level.name
    slots = targets.map(() => document.createElement('span'))
    $('#code').replaceChildren(...slots)
    slots[0].className = 'active'
    hint.textContent = instruction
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
  function capture(time) {
    // Measure the intended stop, independent of the last easing frame.
    run.move(value, goal, targets[found], found)
    run.capture(found, targets[found], goal)
    goal = value = Math.round(value + diff(targets[found] - value))
    const slot = slots[found++]
    slot.textContent = String(wrap(value)).padStart(2, '0')
    slot.className = 'found'
    last = 0
    hold = 0
    freeze = time + 600
    armed = null
    noticeUntil = 0
    sound?.catch()
    pulse(42)
    if (found < level.count) {
      slots[found].className = 'active'
      hint.textContent = 'Keep turning to find the next number'
    } else {
      score(level, run.finish(performance.now()))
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
    const lost = slots[--found]
    lost.className = 'active'
    lost.textContent = ''
    armed = null
    hold = last = 0
    goal = value
    freeze = time + 650
    noticeUntil = time + 1550
    sound?.slip()
    pulse(75)
  }
  $('#again').onclick = replay
  function replay() {
    $('section').hidden = true
    reset()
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
    const previous = value
    const notch = Math.round(value)
    const dragFactor =
      found === level.count
        ? 0
        : Math.max(0, 1 - Math.abs(diff(targets[found] - value)) / level.range)
    value += (goal - value) * (1 - Math.exp(-dt / (58 + 24 * dragFactor)))
    if (Math.abs(goal - value) < 0.005) value = goal
    if (found < level.count) {
      run.move(previous, value, targets[found], found)
      armed = checkSlip(level, found, targets[found], previous, value, armed)
      if (armed === 'slip') slipped(time)
    }
    const remaining = found === level.count ? 0 : diff(targets[found] - value)
    const distance = Math.abs(remaining)
    const ready = found < level.count && aligned(level, found, last, distance)
    // Slow drags can enter the capture window between two whole marks.
    const audible =
      listening && ready && !menuOpen() && audio?.state === 'running'
    if (audible && !ringing) sound.ring()
    ringing = audible
    if (found < level.count && Math.round(value) !== notch && !menuOpen()) {
      if (audio?.state === 'running' && !muted)
        sound.turn(distance, level, listening)
      pulse(5)
    }
    if (found < level.count) {
      const positive = direction(found) > 0
      const cue = touch
        ? positive
          ? 'Swipe up'
          : 'Swipe down'
        : positive
          ? 'Scroll down'
          : 'Scroll up'
      const arrow = positive ? '↶' : '↷'
      let tip = found ? 'Keep turning to find the next number' : instruction
      if (level !== levels[0])
        tip = arrow + '  ' + cue + (distance < level.range ? ' slowly' : '')
      else if (distance < 7) tip = 'Getting close — turn slowly'
      if (
        level !== levels[0] &&
        distance < level.range &&
        remaining * direction(found) < 0
      )
        tip = 'Back up, then ' + cue.toLowerCase()
      if (ready) tip = 'Pause to lock it in'
      if (listening) {
        tip =
          level === levels[0]
            ? 'Listen for the brighter tick'
            : arrow + '  ' + cue + ' · Listen for the tick'
        if (audio?.state !== 'running') tip = 'Tap to enable sound'
      }
      if (time < noticeUntil) tip = 'Tumbler slipped · Recover the last number'
      if (hint.textContent !== tip) hint.textContent = tip
    }
    const near = ready && Math.abs(goal - value) < 0.15
    if (near && !menuOpen()) {
      if (!hold) hold = time
      if (time - hold >= 215) capture(time)
    } else hold = 0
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
        : time < freeze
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
      hold ||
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
    run.start(performance.now())
    last = Math.sign(delta)
    // A single wheel notch must not skip the whole capture window.
    const limit = level.tolerance * 1.8
    // Keyboard input stays exactly one number per press.
    if (input === 'key') goal += delta
    else
      goal = resistedTurn(
        goal,
        input === 'drag' ? delta : last * Math.min(Math.abs(delta), limit),
        targets[found],
        level.range,
      )
    wake()
  }
  addEventListener(
    'wheel',
    (e) => {
      if (menuOpen() || e.ctrlKey) return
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
      turn(['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1, 'key')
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
      hold = 0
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
