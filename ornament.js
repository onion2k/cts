import * as T from 'three'
import { assembly } from './metal.js'
import { bearingMotion } from './train.js'

const tau = 2 * Math.PI
// A swept spoke widens at the hub and flares into the rim. Both the cutout
// and its raised moulding use the same centreline.
export function scrollWheel(a, shape, r, count, hand, detailed) {
  const step = tau / count
  function point(t, u, offset = 0) {
    const radius = r * (0.305 + 0.46 * u)
    const angle = t + hand * (0.39 * u + 0.184 * Math.sin(Math.PI * u)) + offset
    return new T.Vector2(radius * Math.cos(angle), radius * Math.sin(angle))
  }
  for (let i = 0; i < count; i++) {
    const t = i * step
    const p = new T.Path()
    for (let j = 0; j <= 12; j++) {
      const u = j / 12
      const width =
        (0.052 + 0.024 * (1 - u) + 0.047 * (2 * u - 1) ** 6) / (0.45 + 0.55 * u)
      const q = point(t, u, width)
      if (j === 0) p.moveTo(q.x, q.y)
      else p.lineTo(q.x, q.y)
    }
    const outer = t + hand * 0.39
    p.absarc(0, 0, r * 0.765, outer + 0.099, outer + step - 0.099, false)
    for (let j = 11; j > 0; j--) {
      const u = j / 12
      const width =
        (0.052 + 0.024 * (1 - u) + 0.047 * (2 * u - 1) ** 6) / (0.45 + 0.55 * u)
      const q = point(t + step, u, -width)
      p.lineTo(q.x, q.y)
    }
    p.absarc(0, 0, r * 0.305, t + step - 0.123 / 0.45, t + 0.123 / 0.45, true)
    p.closePath()
    shape.holes.push(p)
    if (!detailed) continue
    const ridge = []
    for (let j = 0; j <= 9; j++) {
      const v = point(t, 0.04 + j * 0.101)
      ridge.push(new T.Vector3(v.x, v.y, 0.1))
    }
    const path = new T.CatmullRomCurve3(ridge)
    a.add(new T.TubeGeometry(path, 16, r * 0.012, 6, false), 0xe6b873, 0.38)
    const tip = point(t, 1.075)
    a.ring(0, 3.2, 2, 0xf3c982, 1, 0.5, tip.x, tip.y)
  }
}

export function bearing(parent, z, inner, radius, count, low) {
  const { pitch, orbit, spin } = bearingMotion(inner, radius)
  const housing = assembly(parent, 0, 0, z, inner > 100 ? 240 : 64)
  housing.ring(inner - 1, pitch + radius + 1, -radius, 0x0b0f16, 1)
  housing.ring(inner - 2, inner, 1, 0xe3b574, 0.7)
  housing.ring(pitch + radius, pitch + radius + 2, 1, 0xcc954e, 0.7)
  housing.finish()
  const cage = assembly(parent, 0, 0, z, inner > 100 ? 240 : 64)
  const ball = new T.SphereGeometry(radius, low ? 10 : 18, low ? 7 : 12)
  for (let i = 0; i < count; i++) {
    const t = (tau * i) / count
    const gap = t + Math.PI / count
    cage.box(
      radius * 1.55,
      2,
      -0.6,
      0xca904f,
      pitch * Math.cos(gap),
      pitch * Math.sin(gap),
      gap,
    )
    cage.add(ball, 0xb9c5d2, -2, pitch * Math.cos(t), pitch * Math.sin(t), 0, t)
  }
  const wheel = cage.finish()
  // The surface marks on the balls rotate in their own reference frame.
  const roll = wheel.children[0].material.uniforms.roll.value
  return (angle) => {
    wheel.rotation.z = angle * orbit
    roll.set(Math.cos(spin * angle), Math.sin(spin * angle))
  }
}

// Pierce the blued faceplate over a gold backing. The narrow webs between
// the recessed leaves remain solid, including when seen from the side.
export function medallion(parent) {
  const a = assembly(parent, 0, 0, 204, 144)
  a.ring(0, 35, -9, 0x030406, 1, 0)
  a.ring(32, 78, -3, 0xe0a65a, 1, 0.7)
  const face = new T.Shape()
  face.absarc(0, 0, 78, 0, tau)
  const key = new T.Path()
  key.absarc(0, 8, 14, -1.15, Math.PI + 1.15)
  key.lineTo(-10, -23)
  key.lineTo(10, -23)
  key.closePath()
  face.holes.push(key)
  for (let i = 0; i < 16; i++) {
    const t = (i * tau) / 16
    for (const sign of [-1, 1]) {
      const leaf = new T.Path()
      const pt = (x, y) => [
        x * Math.cos(t) - sign * y * Math.sin(t),
        x * Math.sin(t) + sign * y * Math.cos(t),
      ]
      leaf.moveTo(...pt(36, 1.1))
      leaf.bezierCurveTo(...pt(41, 5.4), ...pt(58, 11.8), ...pt(64, 7.2))
      leaf.bezierCurveTo(...pt(65, 2), ...pt(48, 1.2), ...pt(36, 1.1))
      leaf.closePath()
      face.holes.push(leaf)
    }
  }
  a.shape(face, 2, 0x28313b, 1.1, 0.98, 0.56, 4)
  a.ring(29, 32, 3.5, 0xc99b60, 1)
  a.ring(67, 69, 3.5, 0xe4b978, 0.7)
  a.ring(75, 78, 3.6, 0xe4b978, 0.9)
  for (let i = 0; i < 32; i++) {
    const t = (tau * (i + 0.5)) / 32
    a.ring(
      0,
      1.45,
      3.3,
      0xf2cd8b,
      0.65,
      0.45,
      72 * Math.cos(t),
      72 * Math.sin(t),
    )
  }
  a.finish()
}
