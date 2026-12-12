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
export function resistedTurn(position, delta, target, range) {
  const steps = Math.max(1, Math.ceil(Math.abs(delta) * 4))
  for (let i = 0; i < steps; i++) {
    const distance = Math.abs(diff(target - position))
    const proximity = Math.max(0, 1 - distance / range)
    position += (delta / steps) * (1 - 0.34 * proximity * proximity)
  }
  return position
}
export function tickPitch(distance, range) {
  return 1 + 0.16 * Math.max(0, 1 - distance / range) ** 2
}
