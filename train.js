// Dimensions are in scene units. Every pitch circle uses the same module.
export const moduleSize = 6
const tau = Math.PI * 2
const pressure = Math.PI / 9
const involute = (angle) => Math.tan(angle) - angle
export function toothProfile(n) {
  const r = (n * moduleSize) / 2,
    base = r * Math.cos(pressure)
  const root = r - 1.25 * moduleSize,
    tip = r + moduleSize
  const half = (radius) =>
    (Math.PI / 2 - 0.22) / n +
    involute(pressure) -
    involute(Math.acos(Math.min(1, base / radius)))
  const flank = [
    root,
    Math.max(base, root + 0.2),
    r,
    r + moduleSize / 2,
    tip,
  ].map((radius) => [radius, half(radius)])
  return flank.map(([d, a]) => [d, -a]).concat(flank.reverse())
}
export function makeTrain(x, y, teeth, speed, limit) {
  const gears = [
    { x, y, n: teeth, r: (teeth * moduleSize) / 2, speed, phase: 0 },
  ]
  function mesh(driver, n, degrees) {
    const a = (degrees * Math.PI) / 180,
      r = (n * moduleSize) / 2
    const x = driver.x + (driver.r + r) * Math.cos(a)
    const y = driver.y + (driver.r + r) * Math.sin(a)
    if (
      gears.length >= limit ||
      gears.some(
        (g) =>
          g !== driver &&
          Math.hypot(g.x - x, g.y - y) < g.r + r + 2 * moduleSize + 1,
      )
    )
      return
    // At the contact point the two tooth coordinates sum to half a tooth.
    const phase = a + Math.PI + ((a - driver.phase) * driver.n - Math.PI) / n
    const gear = {
      x,
      y,
      r,
      n,
      phase,
      speed: (-driver.speed * driver.n) / n,
      driver,
    }
    gears.push(gear)
    return gear
  }
  return { gears, mesh, root: gears[0] }
}
export function layout() {
  const front = makeTrain(0, 0, 84, 1, 32)
  for (const side of [0, 180]) {
    const large = front.mesh(front.root, 48, side + 20)
    const small = front.mesh(front.root, 34, side - 21)
    const crown = front.mesh(front.root, 32, side + 86)
    front.mesh(large, 36, side + 52)
    front.mesh(large, 26, side - 29)
    front.mesh(small, 47, side - 36)
    front.mesh(small, 24, side - 118)
    front.mesh(crown, 29, side + 23)
    front.mesh(crown, 25, side + 157)
    front.mesh(crown, 43, side + 91)
  }
  // Fill the outer edges from existing shafts, skipping occupied space.
  for (const g of front.gears.slice(1)) {
    if (Math.abs(g.x) < 410) continue
    for (const a of [0, 55, -55]) front.mesh(g, 38, a + (g.x < 0 ? 180 : 0))
  }
  const back = makeTrain(0, 0, 60, 1, 48)
  for (let i = 0; i < 8; i++) back.mesh(back.root, i % 2 ? 30 : 24, 45 * i + 12)
  for (const g of back.gears) {
    if (Math.abs(g.x) > 820 || Math.abs(g.y) > 540) continue
    const bearing = (Math.atan2(g.y, g.x) * 180) / Math.PI
    for (const a of [0, 65, -65, 35, -35])
      back.mesh(g, 22 + (back.gears.length % 5) * 4, bearing + a)
  }
  return { front: front.gears, back: back.gears }
}

// With a fixed outer race, the ball centre travels at half the inner
// surface speed. The cage carries each ball while it rolls backwards.
export function bearingMotion(inner, ball) {
  const pitch = inner + ball
  const orbit = inner / (2 * pitch)
  return { pitch, orbit, spin: -inner / (2 * ball) - orbit }
}
