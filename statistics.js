import { diff, direction, levels, wrap } from './combination.js'

export function newRun(level) {
  let since = null,
    elapsed = 0,
    started = false,
    travel = 0,
    overshoots = 0,
    crossing = null
  const errors = []
  return {
    start(now) {
      if (started) return
      started = true
      since = now
    },
    pause(paused, now) {
      if (!started) return
      if (paused && since !== null) {
        elapsed += now - since
        since = null
      }
      if (!paused && since === null) since = now
    },
    move(from, to, target, index) {
      if (from === to) return
      const sign = Math.sign(to - from)
      const distance = Math.abs(to - from)
      travel += distance
      if (level !== levels[0] && sign !== direction(index)) {
        if (crossing && (to - crossing.mark) * crossing.sign < 0)
          crossing = null
        return
      }
      // Count a miss only after passing the centre and leaving its capture window.
      const ahead = wrap((target - from) * sign)
      if (ahead <= distance)
        crossing = { mark: Math.round(from + sign * ahead), sign }
      if (crossing && (to - crossing.mark) * crossing.sign > level.tolerance) {
        overshoots++
        crossing = null
      }
    },
    capture(index, target, value) {
      errors[index] = Math.abs(diff(target - value))
      crossing = null
    },
    slip() {
      crossing = null
    },
    finish(now) {
      this.pause(true, now)
      return {
        ms: Math.round(elapsed),
        rotations: Number((travel / 100).toFixed(4)),
        overshoots,
        error: errors.reduce((a, b) => a + b, 0) / level.count,
      }
    },
  }
}

export function record(previous, run) {
  return {
    wins: (previous?.wins ?? 0) + 1,
    fastest: Math.min(previous?.fastest ?? Infinity, run.ms),
    shortest: Math.min(previous?.shortest ?? Infinity, run.rotations),
    precise: Math.min(previous?.precise ?? Infinity, run.error),
    streak: run.overshoots === 0 ? (previous?.streak ?? 0) + 1 : 0,
  }
}
export function duration(ms) {
  const tenths = Math.round(ms / 100)
  return (
    Math.floor(tenths / 600) +
    ':' +
    String(Math.floor(tenths / 10) % 60).padStart(2, '0') +
    '.' +
    (tenths % 10)
  )
}
