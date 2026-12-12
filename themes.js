import * as T from 'three'
import { assembly, group, decal } from './metal.js'

const tau = Math.PI * 2
export const themes = ['victorian', 'blueprint', 'xray', 'modern']

export function themePicker(apply) {
  const menu = document.querySelector('#themes')
  const select = (name) => {
    document.body.dataset.theme = name
    for (const btn of menu.querySelectorAll('[data-style]'))
      btn.setAttribute('aria-pressed', btn.dataset.style === name)
    apply(name)
  }
  let saved
  try {
    saved = localStorage.getItem('cts-theme')
  } catch {}
  select(themes.includes(saved) ? saved : themes[0])
  document.querySelector('#theme').onclick = () => menu.showModal()
  menu.onclick = (e) => {
    const button = e.target.closest('[data-style]')
    if (!button) return
    const name = button.dataset.style
    select(name)
    try {
      localStorage.setItem('cts-theme', name)
    } catch {}
    menu.close()
  }
}

function fastener(a, x, y, z, r) {
  a.ring(0, r + 3, z, 0x070910, 1, 0.5, x, y)
  a.ring(0, r, z + 2, 0x818993, 1.7, 0.72, x, y)
  a.add(
    new T.CylinderGeometry(r * 0.5, r * 0.5, 2, 6).rotateX(Math.PI / 2),
    0x141719,
    0,
    x,
    y,
    z + 2,
  )
}
export function modernDoor(scene, face) {
  const root = group(scene)
  const plate = assembly(root, 0, 0, 0, 128)
  plate.add(new T.PlaneGeometry(4400, 3200), 0x181e26, 0.1, 0, 0, -82)
  for (const r of [311, 322, 490, 505, 691, 703]) {
    plate.ring(r, r + 10, -66, 0x0a0e14, 2)
    plate.ring(r + 1, r + 4, -62, 0x495260, 1)
  }
  const bolts = []
  for (let i = 0; i < 8; i++) {
    const t = (tau * i) / 8
    const axis = group(root)
    axis.rotation.z = t
    const bar = assembly(axis, 0, 0, 0, 64)
    const guide = assembly(axis, 0, 0, 0, 64)
    function cylinder(a, x, length, r, color) {
      a.add(
        new T.CylinderGeometry(r, r, length, 48).rotateZ(Math.PI / 2),
        color,
        0.2,
        x,
        0,
        -15,
      )
    }
    cylinder(bar, 439, 499, 33, 0x8994a1)
    for (const x of [304, 316, 465, 477, 636, 648])
      cylinder(bar, x, 5, 33.5, 0x151e28)
    for (const x of [388, 570]) {
      cylinder(guide, x, 86, 59, 0x343b47)
      for (const sign of [-1, 1]) {
        cylinder(guide, x + sign * 39, 9, 60, 0x788493)
        cylinder(guide, x + sign * 26, 4, 59.5, 0x0a0c0d)
        fastener(guide, x, sign * 26, 40, 9)
      }
    }
    bolts.push(bar.finish())
    guide.finish()
    fastener(
      plate,
      409 * Math.cos(t + tau / 16),
      409 * Math.sin(t + tau / 16),
      -69,
      14,
    )
  }
  plate.ring(0, 284, 52, 0x0a0e12, 10, 0.2, 0, 0, 126)
  plate.ring(0, 273, 81, 0x505864, 6, 0.55, 0, 0, 34)
  plate.ring(0, 259, 117, 0x181e24, 8, 0.38, 0, 0, 42)
  plate.ring(210, 249, 131, 0x646e7b, 4, 0.8, 0, 0, 16)
  plate.ring(0, 211, 134, 0x06080d, 2)
  plate.ring(215, 219, 133, 0x43e0ff, 1)
  for (let i = 0; i < 12; i++) {
    const t = ((i + 0.5) * tau) / 12
    fastener(plate, 233 * Math.cos(t), 233 * Math.sin(t), 132, 8)
  }
  plate.finish()
  const cover = group(face)
  const cap = assembly(cover, 0, 0, 0)
  cap.ring(0, 78, 205, 0x181e27, 3, 0.8)
  cap.ring(65, 67, 206, 0x43e0ff, 0.6)
  cap.finish()
  // Engraved, stationary shield over the rotating grip.
  decal(
    cover,
    115,
    207,
    (c) => {
      c.strokeStyle = '#beeaff'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(0, -35)
      c.lineTo(30, -25)
      c.lineTo(30, -2)
      c.quadraticCurveTo(30, 22, 0, 39)
      c.quadraticCurveTo(-30, 22, -30, -2)
      c.lineTo(-30, -25)
      c.closePath()
      c.stroke()
      c.fillStyle = '#86f1ff'
      c.beginPath()
      c.arc(0, -6, 10, 0, tau)
      c.fill()
      c.fillRect(-4, 0, 8, 17)
    },
    256,
  )
  return {
    root,
    cover,
    update(angle, travel) {
      bolts.forEach(
        (bar, i) =>
          (bar.position.x =
            25 * Math.cos(angle * 2 + i * Math.PI) - 155 * travel),
      )
    },
  }
}

export function draftingMarks(scene) {
  const drawing = decal(
    scene,
    1160,
    164,
    (c) => {
      c.strokeStyle = '#a8e5ff'
      c.fillStyle = '#c4ebff'
      c.lineWidth = 1.35
      c.font = '15px monospace'
      c.setLineDash([10, 6, 2, 6])
      c.beginPath()
      c.arc(0, 0, 293, 0, tau)
      c.stroke()
      c.setLineDash([])
      for (const sign of [-1, 1]) {
        c.save()
        c.scale(sign, sign)
        c.beginPath()
        c.moveTo(202, -213)
        c.lineTo(288, -299)
        c.lineTo(424, -299)
        c.moveTo(287, 0)
        c.lineTo(490, 0)
        c.moveTo(343, -10)
        c.lineTo(343, 10)
        c.stroke()
        c.beginPath()
        c.arc(202, -213, 4, 0, tau)
        c.fill()
        c.restore()
      }
      c.fillText('⌀  586   /   A', 294, -307)
      c.fillText('DETAIL   02', -417, 289)
    },
    2048,
  )
  return drawing
}
