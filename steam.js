import { Vector3 } from 'three'

// Bake a feathered, turbulent puff once. The two small vent canvases can
// keep moving while the much more expensive WebGL surface is idle.
function puff() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(size, size)
  let seed = 711
  const noise = Float32Array.from({ length: 4096 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  })
  const mix = (a, b, t) => a + (b - a) * t
  function sample(x, y) {
    const ix = Math.floor(x),
      iy = Math.floor(y)
    const u = x - ix,
      v = y - iy
    const at = (i, j) => noise[(i & 63) + 64 * (j & 63)]
    return mix(
      mix(at(ix, iy), at(ix + 1, iy), u),
      mix(at(ix, iy + 1), at(ix + 1, iy + 1), u),
      v,
    )
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        y = j / size
      const edge = Math.max(0, 1 - 4 * ((x - 0.5) ** 2 + (y - 0.5) ** 2))
      const warp = sample(5 * x, 5 * y)
      const density =
        0.6 * sample(7 * x + warp, 7 * y + warp) +
        0.28 * sample(14 * x, 14 * y) +
        0.12 * sample(35 * x, 35 * y)
      image.data.set(
        [255, 232, 197, 255 * edge ** 1.6 * density ** 1.6],
        4 * (j * size + i),
      )
    }
  ctx.putImageData(image, 0, 0)
  return canvas
}

export function steam(door, reduced) {
  const cloud = puff()
  const vents = [-1, 1].map((side) => {
    const canvas = document.createElement('canvas')
    canvas.width = 160
    canvas.height = 280
    canvas.style.cssText =
      'position:absolute;width:160px;height:280px;inset:0 auto auto 0;pointer-events:none;transform-origin:0 0'
    canvas.setAttribute('aria-hidden', 'true')
    door.append(canvas)
    return { canvas, ctx: canvas.getContext('2d'), side }
  })
  let release = -Infinity
  let frame = 0,
    last = 0
  function draw(time) {
    frame = 0
    const still = reduced.matches
    if (
      document.hidden ||
      document.body.dataset.theme !== 'victorian' ||
      door.closest('.won')
    )
      return
    if (!still) frame = requestAnimationFrame(draw)
    if (!still && time - last < 1000 / 30 - 1) return
    last = time
    const burst = still ? 0 : Math.max(0, 1 - (time - release) / 1450) ** 2
    for (const { ctx, side, canvas } of vents) {
      if (canvas.hidden) continue
      ctx.clearRect(0, 0, 160, 280)
      const t = (still ? 0 : time / 2250) + side * 0.37
      for (let i = 0; i < 38; i++) {
        const u = (t + i / 38 + 1) % 1
        const birth = t - u
        const size = (20 + 126 * u) * (1 + burst * 0.65)
        const x =
          80 +
          u * (21 * Math.sin(birth * 9 + u * 5) + 10 * Math.sin(birth * 23))
        const y = 270 - u * 224
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(u * 2 + birth * 14)
        ctx.globalAlpha = Math.min(
          1,
          (0.89 - 0.39 * u) * (1 - u * u) * (1 + burst),
        )
        ctx.drawImage(cloud, -size / 2, -size / 2, size, size)
        ctx.restore()
      }
    }
  }
  const point = new Vector3()
  function position(camera) {
    const narrow = innerWidth / innerHeight < 1.19
    for (const { canvas, side } of vents) {
      // Project the actual pipe outlet each time the viewing angle changes.
      const pos = narrow
        ? [-side * 173, -side * 305, 146]
        : [side * 425, -side * 193, 146]
      point.set(...pos).project(camera)
      const x = ((point.x + 1) * innerWidth) / 2,
        y = ((1 - point.y) * innerHeight) / 2
      point.set(pos[0] + 100, pos[1], pos[2]).project(camera)
      const scale =
        (Math.abs(((point.x + 1) * innerWidth) / 2 - x) / 100) *
        (narrow ? 0.75 : 1)
      canvas.hidden = x < -80 * scale || x > innerWidth + 80 * scale
      canvas.style.transform =
        'translate(' +
        x +
        'px,' +
        y +
        'px) scale(' +
        scale +
        ',' +
        -side * scale +
        ') translate(-80px,-270px)'
    }
    if (!frame) draw(performance.now())
  }
  position.release = (time) => {
    release = time
  }
  return position
}
