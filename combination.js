export const levels = [
  { name: 'Easy', count: 3, tolerance: 1.65, range: 12 },
  { name: 'Medium', count: 4, tolerance: 1.25, range: 9 },
  { name: 'Expert', count: 5, tolerance: 0.8, range: 6 },
]
export const wrap = (x) => ((x % 100) + 100) % 100
export const diff = (x) => wrap(x + 50) - 50
export const direction = (index) => (index % 2 ? -1 : 1)
export function combination(level) {
  const targets = []
  for (let i = 0; i < level.count; i++) {
    const previous = targets[i - 1] ?? 0
    const choices = Array.from({ length: 28 }, (_, j) =>
      wrap(previous + direction(i) * (12 + j)),
    ).filter((n) => !targets.includes(n))
    targets.push(choices[Math.floor(Math.random() * choices.length)])
  }
  return targets
}
export function aligned(level, found, last, distance) {
  return (
    (level === levels[0] || last === direction(found)) &&
    distance <= level.tolerance
  )
}

// Integrate in short steps so a single large drag feels like several small ones.
export function resistedTurn(position, delta, target, range, tolerance = -1) {
  const steps = Math.max(1, Math.ceil(Math.abs(delta) * 4))
  for (let i = 0; i < steps; i++) {
    const distance = Math.abs(diff(target - position))
    const proximity = Math.max(0, 1 - distance / range)
    const grip = distance <= tolerance ? 0.38 : 1
    position += (delta / steps) * grip * (1 - 0.34 * proximity * proximity)
  }
  return position
}
export function tickPitch(distance, range) {
  return 1 + 0.16 * Math.max(0, 1 - distance / range) ** 2
}

// Track a real crossing, including 99 → 0. Backing up to correct a miss
// disarms the penalty once the player returns to the approach side.
export const grace = 6
export function checkSlip(level, found, target, before, after, armed) {
  if (level !== levels[2] || found === 0 || target == null) return null
  const sign = direction(found)
  const travel = (after - before) * sign
  if (armed != null) {
    const distance = (after - armed) * sign
    if (distance >= grace) return 'slip'
    if (distance >= 0) return armed
  }
  const ahead = wrap((target - before) * sign)
  if (travel <= 0 || travel < ahead) return null
  const crossing = Math.round(before + sign * ahead)
  return (after - crossing) * sign >= grace ? 'slip' : crossing
}

// The same position drives the hint and the reversal, even between frames.
export function gate(level, found, last, position, target) {
  if (target == null) return { distance: Infinity, ready: false, perfect: false }
  const remaining = diff(target - position)
  const distance = Math.abs(remaining)
  const ready = last !== 0 && aligned(level, found, last, distance)
  const sign = level === levels[0]
    ? Math.sign(remaining) || 1
    : direction(found)
  const backUp = !ready && sign * remaining < 0 && distance < 45
  return {
    distance,
    ready,
    perfect: ready && distance <= 0.5,
    backUp,
    canImprove: ready && remaining * last > 0.5,
    turn: ready ? -last : backUp ? -sign : sign,
  }
}

// A shallow notch slows the wheel at the gate. Continued turning can
// still drive through it. Keep keyboard steps exactly one mark.
export function dialStep(level, position, delta, target, input) {
  if (input === 'key') return position + delta
  const limit = level.tolerance * 1.8
  if (input === 'wheel')
    delta = Math.sign(delta) * Math.min(Math.abs(delta), limit)
  return resistedTurn(position, delta, target, level.range, level.tolerance)
}
