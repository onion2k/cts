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
import { ratchet } from './ticks.js'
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
const menuOpen = () => dialog.open || difficulty.open || themesDialog.open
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
  let audio,
    tick,
    muted = false
  function enable() {
    if (muted || !window.AudioContext) return
    if (!audio) {
      audio = new AudioContext()
      tick = ratchet(audio)
      audio.onstatechange = syncSound
      syncSound()
    }
    if (
      audio.state === 'suspended' &&
      navigator.userActivation?.hasBeenActive !== false
    )
      audio.resume()
  }
  function click(win) {
    if (audio?.state !== 'running' || muted) return
    for (const [f, delay] of [
      [1450, 0],
      [670, 0.036],
      ...(win
        ? [
            [145, 0.29],
            [78, 0.39],
          ]
        : []),
    ]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + delay
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, t)
      osc.frequency.exponentialRampToValueAtTime(f * 0.32, t + 0.045)
      gain.gain.setValueAtTime(0.105, t)
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        t + (f < 200 ? 0.31 : 0.058),
      )
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.34)
    }
  }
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
      click(false)
    }
    syncSound()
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
  function reset() {
    clearTimeout(winTimer)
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
    goal = value = Math.round(value + diff(targets[found] - value))
    const slot = slots[found++]
    slot.textContent = String(wrap(value)).padStart(2, '0')
    slot.className = 'found'
    last = 0
    hold = 0
    freeze = time + 600
    click(found === level.count)
    if (found < level.count) {
      slots[found].className = 'active'
      hint.textContent = 'Keep turning to find the next number'
    } else {
      document.body.classList.add('won')
      $('#result').textContent = slots.map((s) => s.textContent).join('  ·  ')
      winTimer = setTimeout(
        () => {
          $('section').hidden = false
          $('#again').focus()
        },
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 350 : 1660,
      )
    }
  }
  $('#again').onclick = replay
  function replay() {
    $('section').hidden = true
    reset()
    document.body.classList.remove('won')
    wake()
  }
  let frame,
    lastTime = 0,
    slow = 0
  const pointer = new T.Vector2(),
    gaze = new T.Vector2()
  function wake() {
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
    const remaining = found === level.count ? 0 : diff(targets[found] - value)
    const distance = Math.abs(remaining)
    if (
      found < level.count &&
      Math.round(value) !== notch &&
      audio?.state === 'running' &&
      !muted
    )
      tick(distance, level.range)
    const ready = aligned(level, found, last, distance)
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
      if (hint.textContent !== tip) hint.textContent = tip
    }
    const near = ready && Math.abs(goal - value) < 0.15
    if (near && found < level.count && !menuOpen()) {
      if (!hold) hold = time
      if (time - hold >= 215) capture(time)
    } else hold = 0
    safe.update(
      value,
      time < freeze ? 1 : Math.max(0, 1 - distance / level.range) ** 2,
      reduced.matches ? 0 : dt,
      quality,
    )
    const shaded = theme === 'victorian' || theme === 'modern'
    castShadows(theme + value, shaded ? quality : 0)
    contacts(shaded ? quality : 0)
    renderer.render(scene, camera)
    if (theme === 'victorian') positionSteam(camera)
    if (value !== goal || !gaze.equals(pointer) || hold || time < freeze)
      frame = requestAnimationFrame(draw)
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
      if (e.ctrlKey) return
      e.preventDefault()
      turn(
        Math.sign(e.deltaY) *
          Math.min(3, Math.abs(e.deltaY) * (e.deltaMode ? 0.95 : 0.027)),
      )
    },
    { passive: false },
  )
  addEventListener('keydown', (e) => {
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
  document.addEventListener('visibilitychange', wake)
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
  themesDialog.onclose = difficulty.onclose = dialog.onclose = wake
  let theme
  themePicker((name) => {
    theme = name
    safe.setTheme(name)
    renderer.setClearColor(name === 'xray' ? 0x020e13 : 0x090b0e)
    wake()
  })
  wake()
}
