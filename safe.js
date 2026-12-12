import * as T from 'three'
import { assembly, group, decal } from './metal.js'

const tau = Math.PI * 2
const iron = 0x42474e,
  dark = 0x16191d,
  black = 0x070809,
  steel = 0x939aa0,
  brass = 0xc58d50,
  gold = 0xe6b66e
function screw(a, x, y, z, r, angle) {
  a.ring(0, r * 1.22, z, black, 1, 0, x, y)
  a.ring(0, r, z + 2, steel, 1.2, 0.4, x, y)
  a.box(r * 1.55, r * 0.28, z + 2.1, black, x, y, angle)
}
function gear(parent, x, y, z, r, color, n, spokes) {
  const a = assembly(parent, x, y, z, 80)
  const s = new T.Shape()
  for (let i = 0; i < n; i++) {
    for (const [t, offset] of [
      [0, 0],
      [0.15, 0],
      [0.26, 10],
      [0.6, 10],
      [0.71, 0],
    ]) {
      const p = (tau * (i + t)) / n
      s[i + t ? 'lineTo' : 'moveTo'](
        (r + offset) * Math.cos(p),
        (r + offset) * Math.sin(p),
      )
    }
  }
  s.closePath()
  for (let i = 0; i < spokes; i++) {
    const p = new T.Path()
    const t = (tau * i) / spokes
    if (r > 86) {
      p.absarc(0, 0, r * 0.8, t + 0.066, t + tau / spokes - 0.066, false)
      p.absarc(0, 0, r * 0.33, t + tau / spokes - 0.18, t + 0.18, true)
    } else
      p.absarc(Math.cos(t) * r * 0.57, Math.sin(t) * r * 0.57, r * 0.17, 0, tau)
    p.closePath()
    s.holes.push(p)
  }
  a.shape(s, 0, color, 1.5, 0.75)
  a.ring(r * 0.88, r * 0.92, 1, color, 1)
  a.ring(0, r * 0.3, 3, dark, 2)
  a.ring(0, r * 0.27, 6, color, 2)
  a.ring(0, r * 0.19, 8, iron, 1)
  screw(a, 0, 0, 10, r * 0.123, 0.7)
  return a.finish()
}
function arm(parent, x, y, z, length, angle) {
  const a = assembly(parent, x, y, z, 64)
  const s = new T.Shape()
  s.absarc(0, 0, 34, 1.1, tau - 1.1)
  s.absarc(length, 0, 21, -1.1, 1.1)
  s.closePath()
  const hole = new T.Path()
  hole.absarc(53, 0, 9, Math.PI / 2, Math.PI * 1.5)
  hole.absarc(length - 40, 0, 7, -Math.PI / 2, Math.PI / 2)
  hole.closePath()
  s.holes.push(hole)
  a.shape(s, 0, 0x777d84, 2.5)
  a.ring(0, 28, 3, dark, 2)
  a.ring(0, 24, 6, brass, 2)
  screw(a, 0, 0, 8, 15, 0.5)
  screw(a, length, 0, 3, 12, 2)
  const g = a.finish()
  g.rotation.z = angle
  g.userData.rest = angle
  return g
}
export function mechanism(scene, low) {
  const wheels = [],
    arms = [],
    extra = group(scene)
  // Deep-set backing plates and drive wheels fill tall and wide viewports.
  const backing = assembly(scene, 0, 0, -88, 96)
  for (let side of [-1, 1]) {
    for (let y of [275, 530, 800]) {
      backing.ring(0, 253, 1, 0x292c31, 4, 0.6, 0, side * y)
      backing.ring(196, 213, 4, 0x47494b, 3, 0.5, 0, side * y)
    }
    for (let x of [590, 910, 1230]) {
      backing.ring(0, 298, 0, 0x232629, 4, 0.6, side * x, 0)
      backing.ring(225, 243, 5, 0x43464a, 4, 0.5, side * x, 0)
    }
  }
  backing.finish()
  function wheel(parent, x, y, z, r, c, n, spokes, sign) {
    const g = gear(parent, x, y, z, r, c, n, spokes)
    wheels.push([g, (sign * 42) / n])
  }
  for (let side of [-1, 1]) {
    const right = side === 1
    wheel(scene, side * 32, side * 348, -50, 157, 0x484b50, 49, 8, -side)
    wheel(scene, -side * 105, side * 568, -46, 126, 0x595854, 38, 7, side)
    wheel(scene, side * 210, side * 552, -30, 132, iron, 41, 7, -side)
    wheel(scene, side * 798, side * 89, 5, 152, 0x56575a, 47, 8, side)
    wheel(
      scene,
      side * 375,
      right ? 157 : 96,
      36,
      141,
      right ? iron : 0x806342,
      44,
      8,
      side,
    )
    wheel(
      scene,
      side * 332,
      right ? -117 : -174,
      37,
      111,
      right ? 0x987246 : 0x626971,
      35,
      7,
      -side,
    )
    wheel(scene, side * 188, right ? 310 : -351, 18, 94, 0x646970, 30, 6, side)
    wheel(scene, side * 174, right ? -309 : 297, 14, 87, 0x977047, 27, 6, -side)
    wheel(scene, side * 545, right ? -288 : 306, 22, 145, 0x656a70, 45, 8, side)
    wheel(scene, side * 614, right ? 40 : -23, 16, 103, 0x84653e, 32, 6, -side)
    wheel(scene, side * 59, right ? 383 : -405, 11, 71, iron, 22, 6, side)
    if (!low)
      for (let i = 0; i < 5; i++) {
        wheel(
          extra,
          side * (270 + i * 115),
          i % 2 ? 34 : -96,
          0,
          80 + i * 5,
          iron,
          28,
          7,
          side,
        )
        wheel(
          extra,
          side * (310 + i * 121),
          side * (340 - i * 12),
          -24,
          108,
          0x454951,
          34,
          6,
          -side,
        )
        wheel(
          extra,
          side * (303 + i * 130),
          -side * (320 - i * 14),
          -25,
          94,
          0x544935,
          29,
          6,
          side,
        )
      }
    arms.push(
      arm(scene, side * 375, right ? 157 : 96, 68, 259, right ? -0.62 : 2.46),
    )
    arms.push(
      arm(
        scene,
        side * 332,
        right ? -117 : -174,
        69,
        246,
        right ? -0.99 : 3.61,
      ),
    )
    arms.push(
      arm(scene, side * 185, right ? 307 : -349, 63, 218, right ? 2.81 : -0.26),
    )
  }
  const shadowMaterial = new T.MeshBasicMaterial({ color: 0x030406 })
  const shadowCasters = low
    ? []
    : [...arms, ...wheels.filter(([g]) => g.position.z > 5).map(([g]) => g)]
  for (const part of shadowCasters) {
    const shadow = new T.Mesh(part.children[0].geometry, shadowMaterial)
    shadow.scale.z = 0.001
    shadow.position.z = -6
    part.add(shadow)
  }
  const base = assembly(scene, 0, 0, 125, 240)
  base.ring(0, 254, 0, black, 5)
  base.ring(0, 249, 6, 0x565960, 4)
  base.ring(0, 242, 8, 0x26292d, 3)
  base.ring(210, 218, 11, brass, 2)
  base.ring(0, 211, 12, black, 3)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * tau) / 8
    screw(base, 230 * Math.cos(t), 230 * Math.sin(t), 10, 7.4, t + 0.8)
  }
  base.finish()
  const knob = assembly(scene, 0, 0, 145, 240)
  knob.ring(0, 206, 2, 0x977249, 3)
  for (let i = 0; i < 200; i++) {
    const t = (i * tau) / 200
    knob.box(10, 2.8, 2.2, black, 201 * Math.cos(t), 201 * Math.sin(t), t)
  }
  knob.ring(0, 198, 6, gold, 2.5)
  knob.ring(0, 193, 9, 0x1e2125, 3)
  knob.ring(108, 111, 11, steel, 1)
  knob.ring(0, 107, 13, black, 3)
  knob.ring(0, 100, 17, brass, 3)
  knob.ring(0, 95, 19, iron, 3)
  for (let i = 0; i < 120; i++) {
    const t = (i * tau) / 120
    knob.box(11, 2, 19, black, 89 * Math.cos(t), 89 * Math.sin(t), t)
  }
  knob.ring(0, 85, 24, steel, 3)
  knob.ring(0, 81, 26, 0x32363b, 2, 1.25)
  knob.ring(68, 69, 27, 0x16191e, 0.4)
  const dial = knob.finish()
  decal(
    dial,
    400,
    12,
    (c) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '600 26px "Barlow Condensed"'
      c.shadowColor = '#000'
      c.shadowOffsetY = 2
      for (let i = 0; i < 100; i++) {
        const major = i % 10 === 0
        const w = major ? 3.2 : i % 5 === 0 ? 2.5 : 1.6
        c.fillStyle = major ? '#ffc078' : '#e3e2db'
        c.fillRect(-w / 2, -186, w, major ? 21 : i % 5 === 0 ? 16 : 10)
        if (major) {
          c.fillStyle = '#fbf8eb'
          c.fillText(i, 0, -143)
        }
        c.rotate(tau / 100)
      }
    },
    1536,
  )
  const cap = assembly(scene, 0, 0, 176)
  const lock = new T.Shape()
  lock.absarc(0, 9, 13, -1.15, Math.PI + 1.15)
  lock.lineTo(-10, -23)
  lock.lineTo(10, -23)
  lock.closePath()
  cap.shape(lock, 0, black, 2)
  cap.finish()
  const pointer = group(scene, 0, 226, 184)
  const glow = decal(
    pointer,
    160,
    1,
    (c) => {
      const grad = c.createRadialGradient(0, 0, 1, 0, 0, 77)
      grad.addColorStop(0, '#ff5500')
      grad.addColorStop(1, '#ff440000')
      c.fillStyle = grad
      c.fillRect(-80, -80, 160, 160)
    },
    256,
  )
  glow.material.blending = T.AdditiveBlending
  decal(
    pointer,
    48,
    2,
    (c) => {
      c.fillStyle = '#ff752b'
      c.shadowColor = '#ff4200'
      c.shadowBlur = 35
      c.beginPath()
      c.moveTo(-13, -10)
      c.lineTo(13, -10)
      c.lineTo(0, 13)
      c.fill()
    },
    256,
  )
  return {
    extra,
    update(value, heat) {
      const angle = (value * tau) / 100
      dial.rotation.z = angle
      wheels.forEach(([g, k]) => (g.rotation.z = k * angle))
      arms.forEach(
        (g, i) => (g.rotation.z = g.userData.rest + 0.16 * Math.sin(angle + i)),
      )
      for (const g of shadowCasters) {
        const shadow = g.children[1]

        shadow.position.x =
          4 * Math.cos(g.rotation.z) - 7 * Math.sin(g.rotation.z)
        shadow.position.y =
          -7 * Math.cos(g.rotation.z) - 4 * Math.sin(g.rotation.z)
      }
      glow.material.opacity = 0.25 + heat * 0.75
      glow.scale.setScalar(0.54 + heat * 1.3)
    },
  }
}
