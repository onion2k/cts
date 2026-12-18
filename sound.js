import { ratchet } from './ticks.js'

// Keep the lock close and the machinery further back. Muting the master
// also silences sounds already ringing or scheduled.
export function soundscape(ctx) {
  const master = ctx.createGain(),
    room = ctx.createGain()
  master.connect(ctx.destination)
  room.connect(master)
  const tick = ratchet(ctx, master)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function filtered(frequency, q, destination) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    source.buffer = noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    source.connect(filter).connect(destination)
    return source
  }
  function tone(
    f,
    end,
    volume,
    duration,
    delay = 0,
    type = 'sine',
    bus = master,
  ) {
    const t = ctx.currentTime + delay
    const osc = ctx.createOscillator(),
      g = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(f, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(volume, t)
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    osc.connect(g).connect(bus)
    osc.start(t)
    osc.stop(t + duration)
  }
  function hiss(f, volume, duration, delay = 0, bus = room) {
    const g = ctx.createGain(),
      source = filtered(f, 1.3, g)
    g.connect(bus)
    const t = ctx.currentTime + delay
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(volume, t + duration * 0.065)
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    source.start(t)
    source.stop(t + duration)
  }
  const hum = ctx.createGain()
  hum.gain.value = 0.044
  hum.connect(room)
  filtered(104, 2, hum).start()
  const tension = ctx.createOscillator(),
    spring = ctx.createGain()
  spring.gain.value = 0
  tension.connect(spring).connect(room)
  tension.start()
  let lastTooth = -1
  return {
    mix(muted, listening) {
      master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.01)
      room.gain.setTargetAtTime(listening ? 0.12 : 1, ctx.currentTime, 0.06)
    },
    ring(perfect) {
      if (perfect) tone(2380, 2110, 0.04, 0.19, 0.035)
      tone(1840, 1640, 0.054, 0.14)
    },
    turn(distance, level, listening) {
      const close = Math.max(0, 1 - distance / level.range)
      if (!tick(distance, level.range, listening)) return
      if (listening) {
        tone(540 + close * 500, 420 + close * 460, 0.016 + 0.056 * close, 0.075)
      }
      const now = ctx.currentTime
      spring.gain.cancelScheduledValues(now)
      spring.gain.setTargetAtTime(0.008, now, 0.01)
      spring.gain.setTargetAtTime(0, now + 0.032, 0.052)
      tension.frequency.setTargetAtTime(185 + close * 112, now, 0.033)
      if (now - lastTooth > 0.068) {
        tone(320, 132, 0.024, 0.049, 0.012, 'triangle', room)
        hiss(800, 0.033, 0.072, 0.024)
        lastTooth = now
      }
    },
    perfect() {
      tone(1060, 1060, 0.055, 0.2, 0.07)
      tone(1590, 1590, 0.04, 0.22, 0.13)
    },
    catch() {
      tone(1450, 464, 0.105, 0.055, 0, 'triangle')
      tone(670, 220, 0.105, 0.072, 0.036, 'triangle')
    },
    slip() {
      for (let i = 0; i < 4; i++)
        tone(790 - i * 145, 110, 0.084, 0.12, i * 0.059, 'triangle')
      hiss(550, 0.15, 0.32, 0, master)
    },
    vent() {
      hiss(2650, 0.055, 1.45)
      tone(271, 100, 0.023, 0.24, 0, 'triangle', room)
    },
    beat() {
      tone(1750, 660, 0.009, 0.035, 0, 'triangle', room)
    },
    align() {
      tone(880, 260, 0.085, 0.087, 0, 'triangle')
      tone(310, 172, 0.06, 0.14, 0.015)
    },
    retract() {
      hiss(580, 0.23, 0.57, 0, master)
      tone(206, 79, 0.063, 0.44, 0, 'triangle')
    },
    clunk() {
      tone(134, 42, 0.24, 0.68)
      tone(246, 68, 0.12, 0.27, 0.022, 'triangle')
      hiss(950, 0.34, 0.16, 0, master)
      hiss(225, 0.14, 1.1, 0.1, master)
    },
  }
}
