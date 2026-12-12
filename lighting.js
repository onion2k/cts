import * as T from 'three'

// One repeatable surface map shared by the machined parts. Red holds mottling,
// green carries hairline scratches and blue is the fine grain.
export function finishMap() {
  const size = 512
  let seed = 734
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const tile = document.createElement('canvas')
  tile.width = tile.height = size
  const c = tile.getContext('2d')
  c.fillStyle = '#808080'
  c.fillRect(0, 0, size, size)
  const source = document.createElement('canvas')
  for (let n = 4; n <= size; n *= 2) {
    source.width = source.height = n
    const ctx = source.getContext('2d')
    const block = ctx.createImageData(n, n)
    for (let i = 0; i < n * n; i++) {
      block.data.set(
        [255 * rand(), 128, n === size ? rand() * 255 : 128, 255],
        i * 4,
      )
    }
    ctx.putImageData(block, 0, 0)
    c.globalAlpha = n === size ? 0.27 : 0.22
    c.drawImage(source, 0, 0, size, size)
  }
  for (let i = 0; i < 2200; i++) {
    c.globalAlpha = 0.15 + 0.62 * rand()
    c.strokeStyle = i % 2 ? '#80ff80' : '#800080'
    c.lineWidth = 0.35 + rand()
    const x = size * rand(),
      y = size * rand(),
      a = rand() * 6.283,
      len = 1 + rand() ** 6 * 66
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    c.stroke()
  }
  const tex = new T.CanvasTexture(tile)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

export const shadows = {
  shadowDepth: { value: null },
  toLight: { value: new T.Matrix4() },
  softShadows: { value: false },
}

// The main skylight stays fixed. Camera movement needs no new shadow pass.
export function skylight(renderer, scene) {
  const camera = new T.OrthographicCamera(-975, 975, 850, -850, 100, 2600)
  camera.position.set(-405, 530, 1440)
  camera.lookAt(0, 0, 50)
  camera.updateMatrixWorld()
  camera.layers.set(1)
  shadows.toLight.value.multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  )
  const depthOnly = new T.MeshBasicMaterial({
    colorWrite: false,
    side: T.DoubleSide,
  })
  let target, previous
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    previous = undefined
  })
  return (angle, quality) => {
    shadows.softShadows.value = quality > 0
    if (!quality) {
      if (target) {
        target.dispose()
        target = undefined
        shadows.shadowDepth.value = null
      }
      return
    }
    if (target && previous === angle) return
    if (!target) {
      target = new T.WebGLRenderTarget(1536, 1344, {
        depthTexture: new T.DepthTexture(1536, 1344),
      })
      shadows.shadowDepth.value = target.depthTexture
    }
    previous = angle
    scene.overrideMaterial = depthOnly
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
  }
}

// Screen-space contact shading uses only opaque metal. At lower detail the
// fixed skylight and analytic recess shading still work without this pass.
export const contact = {
  cameraDepth: { value: null },
  useContact: { value: false },
  viewSize: { value: new T.Vector2() },
  clipRange: { value: new T.Vector2() },
}
export function depthPass(renderer, scene, camera) {
  let buffer
  const depthOnly = new T.MeshBasicMaterial({ colorWrite: false })
  return (quality) => {
    contact.useContact.value = quality === 2
    if (quality < 2) {
      if (buffer) {
        buffer.dispose()
        buffer = null
        contact.cameraDepth.value = null
      }
      return
    }
    renderer.getDrawingBufferSize(contact.viewSize.value)
    const { x, y } = contact.viewSize.value
    const w = Math.ceil(x * 0.66),
      h = Math.ceil(y * 0.66)
    if (!buffer) {
      buffer = new T.WebGLRenderTarget(w, h, {
        depthTexture: new T.DepthTexture(w, h),
      })
      contact.cameraDepth.value = buffer.depthTexture
    }
    buffer.setSize(w, h)
    contact.clipRange.value.set(camera.near, camera.far)
    const layers = camera.layers.mask
    camera.layers.set(1)
    scene.overrideMaterial = depthOnly
    renderer.setRenderTarget(buffer)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
    camera.layers.mask = layers
  }
}
