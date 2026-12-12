import '@fontsource/barlow-condensed/latin-800-italic.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import './style.css'
import * as T from 'three'
import { light } from './metal.js'
import { mechanism } from './safe.js'

const $ = (s) => document.querySelector(s)
const slots = [...document.querySelectorAll('#code span')]
const dialog = $('dialog')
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
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1300)
camera.position.z = 800
document.fonts.load('600 26px "Barlow Condensed"').then(start, start)
function start() {
  const safe = mechanism(scene, low)
  let quality = low ? 0 : 2,
    scale,
    center
  function resize() {
    const w = innerWidth,
      h = innerHeight
    scale = Math.min(h * (h < 550 ? 0.00129 : 0.00122), w * 0.0018)
    center = h * 0.446
    camera.left = -w / (2 * scale)
    camera.right = -camera.left
    camera.top = center / scale
    camera.bottom = (center - h) / scale
    camera.updateProjectionMatrix()
    safe.extra.visible = quality > 0
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [1, 1.25, 2][quality],
        Math.sqrt([780000, 1550000, 3600000][quality] / (w * h)),
      ),
    )
    renderer.setSize(w, h)
  }
  resize()
  let audio,
    muted = false
  function enable() {
    if (muted || !window.AudioContext) return
    if (!audio) {
      audio = new AudioContext()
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
  const wrap = (x) => ((x % 100) + 100) % 100
  // Shortest distance across the 99 → 0 boundary.
  const diff = (x) => wrap(x + 50) - 50
  const hint = $('#hint b')
  const instruction = touch
    ? 'Swipe up or down to turn the dial'
    : 'Scroll to turn the dial'
  if (touch)
    $('#hint svg').innerHTML = '<path d="M10 2v24M4 8l6-6 6 6M4 20l6 6 6-6"/>'
  function reset() {
    value = goal = found = hold = freeze = 0
    targets = []

    for (const direction of [1, -1, 1]) {
      const previous = targets[targets.length - 1] ?? 0
      const choices = Array.from({ length: 28 }, (_, i) =>
        wrap(previous + direction * (12 + i)),
      ).filter((n) => !targets.includes(n))
      targets.push(choices[Math.floor(Math.random() * choices.length)])
    }
    slots.forEach((s, i) => {
      s.textContent = '–'
      s.className = i ? '' : 'active'
    })
    hint.textContent = instruction
  }
  reset()
  function capture(time) {
    goal = value = Math.round(value + diff(targets[found] - value))
    const slot = slots[found++]
    slot.textContent = String(wrap(value)).padStart(2, '0')
    slot.className = 'found'
    hold = 0
    freeze = time + 600
    click(found === 3)
    if (found < 3) {
      slots[found].className = 'active'
      hint.textContent = 'Keep turning to find the next number'
    } else {
      document.body.classList.add('won')
      $('#result').textContent = slots.map((s) => s.textContent).join('  ·  ')
      setTimeout(
        () => {
          $('section').hidden = false
          $('#again').focus()
        },
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 350 : 1660,
      )
    }
  }
  $('#again').onclick = () => {
    $('section').hidden = true
    reset()
    document.body.classList.remove('won')
    wake()
  }
  let frame,
    lastTime = 0,
    slow = 0
  const targetLight = light.clone()
  function wake() {
    if (!frame) {
      lastTime = performance.now()
      frame = requestAnimationFrame(draw)
    }
  }
  function draw(time) {
    frame = 0
    const dt = Math.max(0, time - lastTime)
    lastTime = time
    // Count sustained slow frames, ignoring long gaps after the tab sleeps.
    if (dt > 27 && dt < 200) slow++
    else slow = Math.max(0, slow - 0.35)
    if (slow >= 14 && quality > 0) {
      quality--
      slow = 0
      resize()
    }
    light.lerp(targetLight, 1 - Math.exp(-dt / 75))
    value += (goal - value) * (1 - Math.exp(-dt / 58))
    if (Math.abs(goal - value) < 0.005) value = goal
    const distance = found === 3 ? 0 : Math.abs(diff(targets[found] - value))
    if (found < 3) {
      const tip =
        distance <= 1.65
          ? 'Pause to lock it in'
          : distance < 7
            ? 'Getting close — turn slowly'
            : found
              ? 'Keep turning to find the next number'
              : instruction
      if (hint.textContent !== tip) hint.textContent = tip
    }
    const near = distance <= 1.65 && Math.abs(goal - value) < 0.25
    if (near && found < 3 && !dialog.open) {
      if (!hold) hold = time
      if (time - hold >= 215) capture(time)
    } else hold = 0
    safe.update(value, time < freeze ? 1 : Math.max(0, 1 - distance / 12) ** 2)
    renderer.render(scene, camera)
    if (
      value !== goal ||
      light.distanceTo(targetLight) > 0.5 ||
      hold ||
      time < freeze
    )
      frame = requestAnimationFrame(draw)
  }
  function turn(delta) {
    if (dialog.open || found === 3 || performance.now() < freeze) return
    enable()
    goal += delta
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
      turn(['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1)
    }
  })
  let drag
  addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#sound')) enable()
    if (!e.target.closest('button,dialog')) drag = e.clientY
  })
  addEventListener('pointermove', (e) => {
    targetLight.set(
      (e.clientX - innerWidth / 2) / scale,
      (center - e.clientY) / scale,
    )
    if (drag != null) {
      turn((drag - e.clientY) / 8)
      drag = e.clientY
    }
    wake()
  })
  addEventListener('pointerup', () => {
    if (drag != null) enable()
  })
  for (const event of ['pointerup', 'pointercancel', 'blur'])
    addEventListener(event, () => (drag = null))
  addEventListener('resize', () => {
    resize()
    wake()
  })
  renderer.domElement.addEventListener('webglcontextrestored', wake)
  dialog.onclose = wake
  wake()
}
