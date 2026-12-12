import { clockwork, unlockMechanism } from './mechanism.js'
import { modernDoor, draftingMarks, themes } from './themes.js'
import { workshop, mounts } from './workshop.js'
import { scrollWheel, bearing, medallion } from './ornament.js'
import { layout, toothProfile } from './train.js'
import * as T from 'three'
import { assembly, group, decal, inscribe, metalStyle } from './metal.js'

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
function jewel(a, x, y, z, r, color) {
  a.ring(0, r * 1.38, z, black, 1, 0.4, x, y)
  a.ring(0, r * 1.25, z + 2, gold, 1.8, 0.6, x, y)
  const gem = new T.IcosahedronGeometry(r, 2)
  gem.computeVertexNormals()
  gem.scale(1, 1, 0.65)
  a.add(gem, color, -1, x, y, z + 2)
}
function gear(parent, { x, y, r, n }, z, color, front, low) {
  const spokes = n > 40 ? 8 : 6
  const a = assembly(parent, x, y, z, front ? 72 : 44)
  const s = new T.Shape()
  const profile = toothProfile(n)
  s.moveTo(
    profile[0][0] * Math.cos(profile[0][1]),
    profile[0][0] * Math.sin(profile[0][1]),
  )
  for (let i = 0; i < n; i++) {
    for (const [d, offset] of profile) {
      const t = (tau * i) / n + offset
      s.lineTo(d * Math.cos(t), d * Math.sin(t))
    }
  }
  s.closePath()
  const ornate = front && r > 86 && n !== 84
  if (ornate) scrollWheel(a, s, r, spokes, n % 4 === 0 ? 1 : -1, !low)
  else
    for (let i = 0; i < spokes; i++) {
      const p = new T.Path()
      const t = (tau * i) / spokes
      if (r > 86) {
        p.absarc(0, 0, r * 0.76, t + 0.066, t + tau / spokes - 0.066, false)
        p.absarc(0, 0, r * 0.33, t + tau / spokes - 0.18, t + 0.18, true)
      } else
        p.absarc(
          Math.cos(t) * r * 0.54,
          Math.sin(t) * r * 0.54,
          r * 0.15,
          0,
          tau,
        )
      p.closePath()
      s.holes.push(p)
    }
  a.shape(s, 0, color, 1.4, 0.75, 0.4, front ? 13 : 9)
  if (!front) {
    a.ring(0, r * 0.25, 4, brass, 2)
    return a.finish()
  }
  a.ring(r * 0.788, r * 0.824, 1, color, 1)
  a.ring(r * 0.84, r * 0.851, 1, black, 0.25)
  if (ornate) {
    a.ring(0.764 * r, 0.784 * r, 1.3, 0xe3af67, 0.65)
    a.ring(0.305 * r, 0.331 * r, 1.1, 0xce9e60, 0.7)
  }
  if (!ornate)
    for (let j = 0; j < spokes; j++) {
      const t = (tau * j) / spokes
      const u = Math.cos(t),
        v = Math.sin(t)
      if (r > 86) a.box(r * 0.44, 3, 0, dark, r * 0.535 * u, r * 0.535 * v, t)
      a.ring(0, 3, 1.5, gold, 1, 0.5, r * 0.805 * u, r * 0.805 * v)
    }
  a.ring(0, r * 0.3, 3, dark, 2)
  a.ring(0, r * 0.27, 6, color, 2)
  a.ring(0, r * 0.19, 8, iron, 1)
  if (n % 3 === 0 || n === 34)
    jewel(a, 0, 0, 10, r * 0.135, n % 2 ? 0x087565 : 0x9c0a23)
  else screw(a, 0, 0, 10, r * 0.123, 0.7)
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
  a.shape(s, 0, 0x996036, 2.5, 0.35, 2.5, 11)
  // Raised stringing follows the taper of the lever beside the cutout.
  for (const side of [-1, 1]) {
    const rail = new T.CatmullRomCurve3([
      new T.Vector3(23, side * 18, 0),
      new T.Vector3(46, side * 21, 0),
      new T.Vector3(length - 46, side * 15, 0),
      new T.Vector3(length - 17, side * 12, 0),
    ])
    a.add(new T.TubeGeometry(rail, 20, 1.35, 7, false), gold, 0.24)
    for (const t of [0.13, 0.92]) {
      const p = rail.getPoint(t)
      a.ring(0, 2.9, 1.6, 0x442f27, 0.8, 0.6, p.x, p.y)
      a.ring(0, 1.8, 2.3, gold, 0.7, 0.6, p.x, p.y)
    }
  }
  a.ring(0, 21, -12, dark, 2, 0.4, 0, 0, 29)
  a.ring(0, 28, 3, dark, 2)
  a.ring(0, 24, 6, brass, 2)
  a.ring(19, 22, 7, 0x553125, 0.7)
  for (let i = 0; i < 12; i++) {
    const t = (i * tau) / 12
    a.ring(0, 1.2, 8, gold, 0.5, 0.3, 20.5 * Math.cos(t), 20.5 * Math.sin(t))
  }
  jewel(a, 0, 0, 8, 15, 0x991329)
  screw(a, length, 0, 3, 12, 2)
  const g = a.finish()
  g.rotation.z = angle
  g.userData.rest = angle
  return g
}
export function mechanism(scene, low) {
  const mechanics = group(scene)
  const classic = group(scene)
  const decoration = group(scene)
  let modern, drawing
  const wheels = [],
    arms = [],
    extra = group(mechanics)
  // Deep-set backing plates and drive wheels fill tall and wide viewports.
  const backing = assembly(mechanics, 0, 0, -183, 96)
  for (let side of [-1, 1]) {
    for (let y of [275, 530, 800]) {
      backing.ring(0, 253, 1, 0x412b1a, 4, 0.6, 0, side * y)
      backing.ring(196, 213, 4, 0x47494b, 3, 0.5, 0, side * y)
    }
    for (let x of [590, 910, 1230]) {
      backing.ring(0, 298, 0, 0x36251b, 4, 0.6, side * x, 0)
      backing.ring(225, 243, 5, 0x43464a, 4, 0.5, side * x, 0)
    }
  }
  backing.add(new T.PlaneGeometry(4600, 3200), 0x28180e, 0.12, 0, 0, -18)
  backing.finish()

  const { front, back } = layout()
  // Repeated gears share vertex buffers even though each shaft turns independently.
  const templates = new Map()
  function instance(g, z, color, detailed) {
    const parent = detailed ? mechanics : extra
    const key = [g.n, color, detailed].join('/')
    if (!templates.has(key)) {
      const part = gear(parent, g, z, color, detailed, low)
      templates.set(key, part)
      return part
    }
    const part = templates.get(key).clone()
    parent.add(part)
    part.position.set(g.x, g.y, z)
    return part
  }
  for (const [index, g] of front.entries()) {
    const wheel = instance(
      g,
      36,
      [0xb27842, 0xc9934e, 0xa47a4a, 0xb37140, 0x996c46][index % 5],
      true,
    )
    wheels.push([wheel, g])
    if (g.n === 48 || g.n === 32)
      arms.push(
        arm(
          mechanics,
          g.x,
          g.y,
          78,
          g.n === 48 ? 258 : 198,
          Math.atan2(g.y, g.x) - (g.n === 48 ? 0.96 : 1.54),
        ),
      )
  }
  if (!low)
    for (const [i, g] of back.entries()) {
      wheels.push([instance(g, -88, i % 2 ? 0xa87642 : 0x745239, false), g])
    }
  mounts(decoration)
  const pressure = workshop(classic, low)
  const balance = clockwork(classic)
  const lock = unlockMechanism(scene)
  const ornament = group(lock.face)
  const base = assembly(decoration, 0, 0, 125, 240)
  base.ring(0, 269, -30, 0x513221, 4, 0.4, 0, 0, 36)
  base.ring(255, 267, -26, brass, 2)
  for (let i = 0; i < 104; i++) {
    const a = (tau * i) / 104
    base.add(
      new T.BoxGeometry(16, 8, 25),
      0x946536,
      0.4,
      265 * Math.cos(a),
      265 * Math.sin(a),
      -42,
      a,
    )
  }
  base.ring(0, 254, 0, 0x302921, 5, 0.5, 0, 0, 66)
  base.ring(250, 255, -13, brass, 1, 0.5, 0, 0, 4)
  base.ring(0, 249, 6, brass, 4)
  base.ring(0, 242, 8, 0x30251e, 3)
  base.ring(218, 221, 11, brass, 1)
  base.ring(0, 211, 12, black, 3)
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * tau) / 8
    if (![0, 3, 4, 7].includes(i))
      screw(base, 230 * Math.cos(t), 230 * Math.sin(t), 10, 7.4, t + 0.8)
  }
  for (let i = 0; i < 4; i++) {
    const t = (tau * (i + 0.5)) / 4
    jewel(base, 230 * Math.cos(t), 230 * Math.sin(t), 10, 9, 0x087360)
  }
  base.finish()
  inscribe(base.root, 500, 8.25, (c) => {
    c.strokeStyle = '#d9a45c'
    c.lineWidth = 1.35
    // Centre the scrolls between the settings, clear of the screw heads.
    c.rotate(tau / 32)
    for (let i = 0; i < 16; i++) {
      for (const sign of [1, -1]) {
        c.save()
        c.scale(sign, sign)
        c.translate(sign * 230, 0)
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(9, -8, 7, -22, 0, -21)
        c.bezierCurveTo(-9, -19, -4, -10, 0, -15)
        c.moveTo(0, 0)
        c.quadraticCurveTo(-10, -7, -4, -28)
        c.stroke()
        c.restore()
      }
      c.rotate(tau / 16)
    }
  })

  const race = bearing(decoration, 144, 206, 6.1, 52, low)
  const knob = assembly(lock.face, 0, 0, 145, 240)
  knob.ring(0, 206, 2, 0x977249, 3, 0.5, 0, 0, 11)
  for (let i = 0; i < 200; i++) {
    const t = (i * tau) / 200
    knob.box(10, 2.8, 2.2, black, 201 * Math.cos(t), 201 * Math.sin(t), t)
  }
  knob.ring(0, 198, 6, gold, 2.5)
  knob.ring(0, 193, 9, 0x27231f, 3)
  knob.ring(108, 111, 11, steel, 1)
  knob.ring(0, 107, 13, black, 3)
  knob.ring(0, 100, 17, brass, 3)
  // The grip projects forward of the numbered scale, with flutes down its sides.
  knob.ring(0, 92, 44, 0x554435, 2, 0.6, 0, 0, 27)
  knob.ring(0, 95, 49, iron, 3, 0.5, 0, 0, 4)
  for (let i = 0; i < 120; i++) {
    const t = (i * tau) / 120
    knob.add(
      new T.BoxGeometry(3, 2.4, 26),
      brass,
      0.2,
      92 * Math.cos(t),
      92 * Math.sin(t),
      31,
      t,
    )
    knob.box(11, 2, 49, black, 89 * Math.cos(t), 89 * Math.sin(t), t)
  }
  knob.ring(76, 85, 54, steel, 3)
  knob.ring(77, 81, 56, 0x32363b, 2, 1.25)

  const dial = knob.finish()
  inscribe(
    dial,
    400,
    9.3,
    (c) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '600 26px "Barlow Condensed"'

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
  medallion(ornament)
  const pointer = group(scene, 0, 226, 155)
  const mount = assembly(pointer, 0, 0, 0, 48)
  mount.ring(0, 18, 0, dark, 2, 0.45, 0, 0, 19)
  mount.ring(16, 19, 1, brass, 1)
  mount.finish()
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
    setTheme(name) {
      const mode = themes.indexOf(name)
      classic.visible = mode === 0
      mechanics.visible =
        decoration.visible =
        ornament.visible =
          name !== 'modern'
      if (name === 'modern' && !modern) modern = modernDoor(scene, lock.face)
      if (modern) modern.root.visible = modern.cover.visible = name === 'modern'
      if (name === 'blueprint' && !drawing) drawing = draftingMarks(scene)
      if (drawing) drawing.visible = name === 'blueprint'
      metalStyle(mode, mechanics)
    },
    update(value, heat, dt, quality, time, elapsed, count) {
      const travel = lock.update(elapsed, count)
      balance(time)
      const angle = (value * tau) / 100
      dial.rotation.z = angle
      if (decoration.visible) race(angle)
      if (classic.visible) pressure(angle, heat ?? 0, dt, quality)
      if (modern?.root.visible) modern.update(angle, travel)
      wheels.forEach(
        ([g, gear]) => (g.rotation.z = gear.phase + gear.speed * angle),
      )
      arms.forEach(
        (g, i) => (g.rotation.z = g.userData.rest + 0.16 * Math.sin(angle + i)),
      )
      glow.visible = heat !== null
      glow.material.opacity = 0.25 + (heat ?? 0) * 0.75
      glow.scale.setScalar(0.54 + (heat ?? 0) * 1.3)
    },
  }
}
