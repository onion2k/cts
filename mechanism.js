import * as T from 'three'
import { assembly, group } from './metal.js'

const tau = Math.PI * 2,
  brass = 0xc29251,
  gold = 0xf6cb7c,
  steel = 0x7f909a,
  iron = 0x292c31
const ease = (x) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

// A spring-driven balance, fork and escape wheel, independent of dial input.
export function clockwork(parent) {
  const base = group(parent, 0, 0, 110)
  const wheel = assembly(base, 0, 0, 0, 72)
  wheel.ring(54, 61, 2, brass, 1.7, 0.65, 0, 0, 6)
  wheel.ring(50, 53, 2, gold, 0.8)
  for (let i = 0; i < 8; i++) {
    const t = (i * tau) / 8
    if (i % 2 === 0)
      wheel.box(48, 5, 1, brass, 28 * Math.cos(t), 28 * Math.sin(t), t)
    wheel.ring(0, 3, 5, steel, 0.8, 0.4, 57 * Math.cos(t), 57 * Math.sin(t))
  }
  wheel.ring(0, 14, 4, iron, 2)
  wheel.ring(0, 10, 7, gold, 1)
  wheel.ring(0, 5, 9, 0x90311c, 1)
  const spring = []
  for (let i = 0; i <= 128; i++) {
    const a = (i * tau) / 32,
      r = 14 + i * 0.25
    spring.push(new T.Vector3(r * Math.cos(a), r * Math.sin(a), -4))
  }
  wheel.add(
    new T.TubeGeometry(new T.CatmullRomCurve3(spring), 140, 1, 5),
    steel,
  )
  const balance = wheel.finish()
  const fork = assembly(base, 61, 0, 9, 32)
  for (const s of [-1, 1]) fork.box(34, 5, 1, gold, 2, s * 7, s * 0.32)
  fork.ring(0, 7, 3, steel, 1)
  const pallet = fork.finish()
  const gear = assembly(base, 98, 0, 0, 48)
  gear.ring(17, 25, 1, brass, 1)
  for (let i = 0; i < 16; i++) {
    const t = (tau * i) / 16
    gear.box(9, 4, 1, brass, 27 * Math.cos(t), 27 * Math.sin(t), t + 0.35)
    if (i % 4 === 0)
      gear.box(22, 4, 0, gold, 9 * Math.cos(t), 9 * Math.sin(t), t)
  }
  gear.ring(0, 9, 3, steel, 1)
  const escape = gear.finish()
  return (time) => {
    const narrow = innerWidth / innerHeight < 1.19
    base.position.set(narrow ? 104 : -339, narrow ? 300 : 124, 105)
    base.rotation.z = narrow ? Math.PI : Math.PI * 0.5
    base.scale.setScalar(narrow ? 0.64 : 0.87)
    const beat = time / 690
    balance.rotation.z = Math.sin(beat * Math.PI) * 0.91
    pallet.rotation.z = 0.35 * Math.tanh(Math.cos(beat * Math.PI) * 5)
    escape.rotation.z =
      (-(Math.floor(beat) + ease(((beat % 1) - 0.44) * 9)) * tau) / 16
  }
}

export const alignedAt = (index) => 1130 + index * 240
export function unlockTiming(count) {
  const last = alignedAt(count - 1)
  return { last, slide: last + 190, open: last + 710 }
}

// The lid pivots on its left edge. Under it, concentric slotted discs
// register one by one before the latch and radial bolts can withdraw.
export function unlockMechanism(scene) {
  const lid = group(scene, -205, 0, 148)
  const face = group(lid, 205, 0, -148)
  const back = assembly(face, 0, 0, 140, 120)
  back.ring(0, 204, 0, iron, 3, 0.6, 0, 0, 10)
  back.ring(177, 200, 4, brass, 2)
  back.ring(56, 61, 5, gold, 1)
  back.ring(0, 48, 9, steel, 3)
  back.ring(0, 25, 15, brass, 2)
  for (let i = 0; i < 12; i++) {
    const t = (i * tau) / 12
    back.ring(0, 7, 6, steel, 1, 0.6, 188 * Math.cos(t), 188 * Math.sin(t))
  }
  back.finish().rotation.y = Math.PI
  const inner = group(scene, 0, 0, 143)
  const hub = assembly(inner, 0, 0, 0, 96)
  hub.ring(0, 202, 0, 0x14181d, 4)
  hub.ring(0, 39, 15, brass, 4)
  hub.ring(0, 28, 18, iron, 3)
  hub.ring(0, 18, 20, steel, 3)
  hub.box(23, 5, 21, iron)
  hub.finish()
  const discs = []
  for (let i = 0; i < 5; i++) {
    const a = assembly(inner, 0, 0, 6, 144)
    const s = new T.Shape()
    const r = 43 + 22 * i
    s.absarc(
      0,
      0,
      r + 18,
      Math.PI / 2 + 12 / (r + 18),
      Math.PI * 2.5 - 12 / (r + 18),
    )
    s.absarc(0, 0, r, Math.PI * 2.5 - 12 / r, Math.PI / 2 + 12 / r, true)
    s.closePath()
    a.shape(s, 7, i % 2 ? steel : brass, 1.8, 0.85, 1, 7)
    for (let j = 1; j < 24; j++) {
      const t = (tau * j) / 24
      a.box(
        j % 3 ? 7 : 14,
        2.6,
        7.2,
        iron,
        (r + 9) * Math.sin(t),
        (r + 9) * Math.cos(t),
        Math.PI / 2 - t,
      )
    }
    for (const side of [-1, 1]) a.box(5, 15, 7.5, gold, side * 17, r + 8)
    discs.push(a.finish())
  }
  const catchPlate = assembly(inner, 0, 0, 16, 48)
  catchPlate.box(16, 111, 1, gold, 0, 107)
  catchPlate.ring(0, 15, 3, steel, 2, 0.4, 0, 161)
  const latch = catchPlate.finish()
  const bars = []
  for (let i = 0; i < 4; i++) {
    const axis = group(inner)
    axis.rotation.z = ((i + 0.5) * tau) / 4
    const shaft = assembly(axis, 0, 0, 0, 48)
    shaft.add(
      new T.CylinderGeometry(14, 14, 139, 32).rotateZ(Math.PI / 2),
      steel,
      0.4,
      239,
      0,
      15,
    )
    for (const x of [181, 273, 285])
      shaft.add(
        new T.CylinderGeometry(15, 15, 6, 32).rotateZ(Math.PI / 2),
        brass,
        0.5,
        x,
        0,
        15,
      )
    bars.push(shaft.finish())
    const guide = assembly(axis, 0, 0, 0)
    guide.add(
      new T.CylinderGeometry(22, 22, 39, 32).rotateZ(Math.PI / 2),
      iron,
      0.3,
      215,
      0,
      15,
    )
    for (const x of [197, 233])
      guide.add(
        new T.CylinderGeometry(23, 23, 5, 32).rotateZ(Math.PI / 2),
        gold,
        0.3,
        x,
        0,
        15,
      )
    guide.finish()
  }
  inner.visible = false
  return {
    face,
    update(elapsed, count) {
      inner.visible = elapsed > 0
      lid.rotation.y = -ease((elapsed - 130) / 620) * 1.94
      if (!inner.visible) return 0
      const { last, slide } = unlockTiming(count)
      discs.forEach((disc, i) => {
        disc.visible = i < count
        disc.rotation.z =
          (i % 2 ? 1 : -1) *
          (1.55 + i * 0.47) *
          (1 - ease((elapsed - alignedAt(i) + 470) / 470))
      })
      latch.position.y = 102 * (1 - ease((elapsed - last) / 190))
      const travel = ease((elapsed - slide) / 465)
      bars.forEach((bar) => (bar.position.x = -108 * travel))
      return travel
    },
  }
}
