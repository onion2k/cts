import * as T from 'three'
import { assembly, decal, group } from './metal.js'

const brass = 0xc18d50,
  copper = 0xb26638,
  gilt = 0xe5b570,
  ebony = 0x241914
const tau = 2 * Math.PI

// Rounded elbows tangent to each straight run of pipe.
function line(points, bend) {
  const path = new T.CurvePath()
  let p = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const m = points[i],
      next = points[i + 1]
    const r = Math.min(
      bend,
      m.distanceTo(points[i - 1]) * 0.49,
      m.distanceTo(next) * 0.49,
    )
    const a = m.clone().lerp(points[i - 1], r / m.distanceTo(points[i - 1]))
    const b = m.clone().lerp(next, r / m.distanceTo(next))
    path.add(new T.LineCurve3(p, a))
    path.add(new T.QuadraticBezierCurve3(a, m, b))
    p = b
  }
  path.add(new T.LineCurve3(p, points.at(-1)))
  return path
}
function pipe(a, coords, r, depth, metal = copper, joints = []) {
  const path = line(
    coords.map(([x, y]) => new T.Vector3(x, y, depth)),
    Math.max(16, r * 3.6),
  )
  for (const segment of path.curves) {
    a.add(
      new T.TubeGeometry(segment, segment.isLineCurve3 ? 2 : 16, r, 24),
      metal,
      0.1,
    )
  }
  for (const [x, y, horizontal] of joints) {
    const angle = horizontal ? Math.PI / 2 : 0
    for (const [shift, width, diameter, alloy] of [
      [0, 1.94, 1.22, metal],
      [-0.94, 0.28, 1.32, brass],
      [0.94, 0.28, 1.32, brass],
      [0.65, 0.09, 1.26, ebony],
    ]) {
      a.add(
        new T.CylinderGeometry(r * diameter, r * diameter, width * r, 24),
        alloy,
        0.12,
        x + (horizontal ? shift * r : 0),
        y + (horizontal ? 0 : shift * r),
        depth,
        angle,
      )
    }
  }
}
function bolt(a, x, y, z, r) {
  a.ring(0, r * 1.23, z, ebony, 1, 0.5, x, y)
  a.add(
    new T.CylinderGeometry(r * 0.86, r, r * 0.72, 6).rotateX(Math.PI / 2),
    brass,
    0.3,
    x,
    y,
    z + r * 0.35,
    0.42,
  )
  a.ring(0, 0.61 * r, z + r * 0.83, 0x85603d, 1, 0.6, x, y)
  a.box(r * 0.92, r * 0.19, z + r * 0.87, ebony, x, y, x * 0.13)
}

function gauge(parent, x, y, z, r, title, index) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(r / 64)
  const a = assembly(g, 0, 0, 0, 96)
  a.ring(0, 64, 0, 0x372013, 4, 0.4, 0, 0, 27)
  a.ring(0, 61, 4, brass, 3)
  a.ring(0, 55, 6, 0x59321e, 1)
  a.ring(49, 53, 9, gilt, 1.9)
  a.ring(0, 49, 7, ebony, 2)
  for (let i = 0; i < 4; i++) {
    const t = (tau * (i + 0.5)) / 4
    bolt(a, 57 * Math.cos(t), 57 * Math.sin(t), 5, 2.9)
  }
  a.finish()
  const dial = decal(
    g,
    100,
    7.6,
    (c) => {
      const paper = c.createRadialGradient(-10, -18, 4, 0, 0, 48)
      paper.addColorStop(0, '#ffe5ab')
      paper.addColorStop(0.72, '#d2ad76')
      paper.addColorStop(0.92, '#b48b57')
      paper.addColorStop(1, '#412411')
      c.fillStyle = paper
      c.beginPath()
      c.arc(0, 0, 48, 0, tau)
      c.fill()
      c.fillStyle = '#653a1926'
      for (let i = 0; i < 1700; i++) {
        const a = i * 2.39996,
          d = 47 * Math.sqrt(i / 1700)
        c.fillRect(
          d * Math.cos(a),
          d * Math.sin(a),
          0.75 + 0.46 * Math.sin(i * 34),
          0.48,
        )
      }
      c.fillStyle = c.strokeStyle = '#301a0e'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 8px Georgia,serif'
      c.lineWidth = 0.65
      c.beginPath()
      c.arc(0, 0, 41, 0.75 * Math.PI, 2.25 * Math.PI)
      c.stroke()
      for (let i = 0; i <= 50; i++) {
        const t = (i / 50 - 0.5) * 1.5 * Math.PI
        c.save()
        c.rotate(t)
        c.fillStyle = i > 42 ? '#8c2914' : '#301a0e'
        c.fillRect(-0.55, -41, i % 5 ? 0.7 : 1.3, i % 5 ? 3 : 6)
        c.restore()
        if (i % 5 === 0) c.fillText(i * 2, 29 * Math.sin(t), -29 * Math.cos(t))
      }
      c.font = 'bold 6px Georgia,serif'
      c.fillText(title, 0, 17)
      c.font = 'italic 6px Georgia,serif'
      c.fillText('Nº 18' + (72 + index), 0, 25)
      c.beginPath()
      c.arc(0, 0, 44, 0, tau)
      c.stroke()
    },
    384,
  )
  dial.renderOrder = 1
  const hand = assembly(g, 0, 0, 10, 32)
  const s = new T.Shape()
  s.moveTo(-2, -13)
  s.lineTo(0, 38)
  s.lineTo(2, -13)
  s.closePath()
  hand.shape(s, 0, 0x100c09, 0.25)
  hand.ring(0, 4, 1, ebony, 0.6)
  hand.ring(0, 2.5, 2, brass, 0.7)
  hand.ring(0, 2.6, 0, ebony, 0.6, 0, 0, -11)
  const needle = hand.finish()
  const glass = decal(
    g,
    100,
    13,
    (c) => {
      c.beginPath()
      c.arc(0, 0, 48, 0, tau)
      c.clip()
      const reflection = c.createLinearGradient(-30, -45, 15, 40)
      for (const [stop, color] of [
        [0, '#ffefcf80'],
        [0.28, '#fff7eb16'],
        [0.29, '#ffe8be00'],
        [0.9, '#ffeed400'],
        [1, '#ffe5bb33'],
      ])
        reflection.addColorStop(stop, color)
      c.fillStyle = reflection
      c.fillRect(-50, -50, 100, 100)
      c.lineWidth = 1.2
      c.strokeStyle = '#fff9d882'
      c.beginPath()
      c.arc(0, 0, 46, 3.45, 4.53)
      c.stroke()
    },
    256,
  )
  glass.renderOrder = 2
  return (angle, heat) =>
    (needle.rotation.z =
      1.46 * Math.sin(angle * 0.87 + index * 2.3 + 0.8) - heat * 0.48)
}

// Pierced cast-iron scrollwork at the outer edge of the mechanism.
function gallery(a, side, low) {
  const cx = side * 850,
    cy = side * 274
  for (const [radius, width, material] of [
    [278, 11, ebony],
    [270, 4, brass],
    [210, 8, ebony],
    [203, 3, brass],
  ]) {
    a.add(
      new T.TorusGeometry(radius, width, 10, 128),
      material,
      0.13,
      cx,
      cy,
      0,
    )
  }
  const count = 23
  for (let i = 0; i < count; i++) {
    const t = (tau * i) / count
    if (Math.cos(t) * side > 0.32) continue
    if (!low)
      for (const sign of [-1, 1]) {
        const points = []
        for (let j = 0; j <= 30; j++) {
          const u = j / 30,
            theta = sign * (u * 7.35 - 1.55),
            d = 23 * (1 - 0.85 * u)
          const x = 239 + Math.cos(theta) * d,
            y = sign * 22 + Math.sin(theta) * d
          points.push(
            new T.Vector3(
              cx + x * Math.cos(t) - y * Math.sin(t),
              cy + x * Math.sin(t) + y * Math.cos(t),
              0,
            ),
          )
        }
        a.add(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(points),
            low ? 14 : 30,
            3.1,
            7,
          ),
          copper,
          0.13,
        )
      }
    a.box(53, 6, 0, brass, cx + 240 * Math.cos(t), cy + 240 * Math.sin(t), t)
    bolt(a, cx + 270 * Math.cos(t), cy + 270 * Math.sin(t), 6, 5.8)
  }
}

export function workshop(scene, low) {
  const front = assembly(scene, 0, 0, 122, 64)
  const drift = vapour(scene)
  castings(scene, low)
  const back = assembly(scene, 0, 0, -5, 48)
  for (const sign of [-1, 1]) {
    const flip = (coords) => coords.map(([x, y, h]) => [sign * x, sign * y, h])
    // Feed lines run behind the main wheels before rising to the gauges.
    pipe(
      back,
      flip([
        [-1200, 116],
        [-418, 116],
        [-418, 190],
        [-262, 190],
        [-262, 920],
      ]),
      16,
      0,
      copper,
      flip([
        [-465, 116, 1],
        [-262, 275],
        [-262, 440],
      ]),
    )
    pipe(
      back,
      flip([
        [-1150, -175],
        [-365, -175],
        [-365, -280],
        [-86, -280],
        [-86, -910],
      ]),
      8,
      0,
      brass,
    )
    pipe(
      front,
      flip([
        [-960, -258],
        [-489, -258],
        [-489, 30],
        [-489, 171],
        [-358, 171],
        [-358, 630],
      ]),
      13,
      0,
      copper,
      flip([
        [-489, -191],
        [-489, -42],
        [-489, 119],
        [-358, 266],
        [-570, -258, 1],
      ]),
    )
    pipe(
      front,
      flip([
        [-926, -223],
        [-522, -223],
        [-522, -92],
        [-595, -92],
        [-595, 645],
      ]),
      6.5,
      1,
      brass,
      flip([
        [-522, -151],
        [-595, 64],
        [-595, 218],
      ]),
    )
    pipe(
      front,
      flip([
        [-700, 332],
        [-208, 332],
        [-208, 850],
      ]),
      9,
      -10,
      copper,
      flip([
        [-287, 332, 1],
        [-208, 410],
      ]),
    )
    pipe(
      front,
      flip([
        [-700, 365],
        [-146, 365],
        [-146, 780],
      ]),
      5,
      -12,
      brass,
    )
    gallery(front, sign, low)
    // Inner vents keep the steam within the frame on portrait screens.
    pipe(
      front,
      flip([
        [208, 371],
        [208, 274],
        [173, 274],
        [173, 305],
      ]),
      6,
      24,
      copper,
      flip([[173, 296]]),
    )
    pipe(
      front,
      flip([
        [-489, 114],
        [-425, 114],
        [-425, 193],
      ]),
      6,
      24,
      copper,
      flip([[-425, 177]]),
    )
    pipe(
      front,
      flip([
        [182, 900],
        [182, 462],
        [96, 462],
        [96, 391],
        [-126, 391],
      ]),
      12,
      -9,
      copper,
      flip([
        [182, 520],
        [36, 391, 1],
      ]),
    )
  }
  front.finish()
  back.finish()
  const gauges = [
    [-489, 35, 153, 72, 'STEAM'],
    [489, -36, 153, 62, 'BAR'],
    [593, -99, 157, 49, 'TEMP'],
    [-595, -66, 152, 40, 'PSI'],
    [-149, 350, 140, 53, 'PSI'],
    [163, -340, 140, 48, 'BAR'],
  ].map((args, i) => gauge(scene, ...args, i))
  return (angle, heat, dt, quality) => {
    drift(angle, dt, quality)
    gauges.forEach((move) => move(angle, heat))
  }
}

// Warm vapour sits between the layers of machinery. A shared noise tile
// supplies wisps at several scales without needing a particle simulation.
function vapour(scene) {
  const data = new Uint8Array(256 * 256)
  let seed = 197
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat)
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  const drift = { value: 0 }
  const octaves = { value: 5 }
  const geometry = new T.PlaneGeometry(1, 1)
  for (const [x, y, z, w, h, amount] of [
    [-335, 72, 60, 366, 653, 0.46],
    [348, -106, 56, 358, 621, 0.32],
    [205, 332, 76, 330, 410, 0.24],
    [-142, -336, 83, 342, 428, 0.21],
  ]) {
    const fog = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: {
          noise: { value: noise },
          drift,
          octaves,
          strength: { value: amount },
          offset: { value: x * 0.17 },
        },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 vUv;
   void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
   varying vec2 vUv;
   uniform sampler2D noise;
   uniform float drift,strength,offset;
   uniform int octaves;
   float clouds(vec2 p){
    float sum=0.;
    for(int i=0;i<octaves;i++){
      sum+=(texture2D(noise,p/256.).r-.5)*exp2(-float(i)*.65);
      p=mat2(1.6,1.25,-1.25,1.6)*p;
    }
    return sum;
   }
   void main(){
    vec2 uv=vUv-.5;
    vec2 p=uv*vec2(4.,7.)+vec2(offset,-drift);
    float distortion=clouds(p);
    float steam=clouds(p*1.65+distortion*1.6);
    float fade=1.-smoothstep(.08,.49,length(uv));
    float haze=clamp(.4+steam+.24*distortion,.09,1.);
    vec3 tone=mix(vec3(1.,.46,.12),vec3(1.,.86,.63),vUv.y);
    gl_FragColor=vec4(tone,fade*strength*haze);
   }`,
      }),
    )
    fog.scale.set(w, h, 1)
    fog.position.set(x, y, z)
    scene.add(fog)
  }
  let previous = 0
  return (angle, dt, quality) => {
    // Keep all plumes and their phase when detail changes. Only drop fine noise.
    octaves.value = 3 + quality
    // Movement stirs the vapour in either direction without a permanent idle loop.
    drift.value +=
      Math.min(Math.abs(angle - previous), 0.2) * 0.22 +
      Math.min(dt, 40) * 0.00068
    previous = angle
  }
}

function castings(parent, low) {
  const frame = assembly(parent, 0, 0, 144, 48)
  for (const side of [-1, 1]) {
    const plate = new T.Shape()
    const outline = [
      [356, 535],
      [356, 277],
      [404, 230],
      [510, 230],
      [562, 177],
      [1240, 177],
      [1240, 815],
      [356, 815],
    ]
    for (const [i, [x, y]] of outline.entries())
      plate[i ? 'lineTo' : 'moveTo'](side * x, side * y)
    plate.closePath()
    // The opening is cut through the plate so the rotating wheels remain visible.
    const x = side * 534,
      y = side * 404
    const opening = new T.Path()
    opening.absarc(x, y, 94, 0, tau)
    plate.holes.push(opening)
    frame.shape(plate, 0, 0x765035, 3, 0.22, 3, 14)
    frame.ring(93, 110, 4, ebony, 2, 0.55, x, y)
    frame.ring(90, 99, 10, brass, 3, 0.6, x, y, 14)
    frame.ring(109, 113, 5, brass, 1, 0.45, x, y)
    for (let i = 0; i < 16; i++) {
      const t = (i * tau) / 16
      bolt(frame, x + 104 * Math.cos(t), y + 104 * Math.sin(t), 5, 4)
      if (low) continue
      // Copper volutes around each inspection port.
      const points = []
      for (let k = 0; k <= 30; k++) {
        const u = k / 30,
          angle = u * 7.7,
          rad = 15 - 12 * u
        const m = 75 + Math.cos(angle) * rad,
          n = Math.sin(angle) * rad
        points.push(
          new T.Vector3(
            x + m * Math.cos(t) - n * Math.sin(t),
            y + m * Math.sin(t) + n * Math.cos(t),
            5,
          ),
        )
      }
      frame.add(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 26, 2.5, 7),
        copper,
      )
    }
    frame.ring(59, 63, 6, brass, 1.4, 0.48, x, y)
    for (let k = 0; k < 3; k++) {
      const x0 = side * (748 + k * 38)
      pipe(
        frame,
        [
          [x0, side * 798],
          [x0, side * (264 - 29 * k)],
          [x0 + side * 168, side * (264 - 29 * k)],
        ],
        10,
        22,
        brass,
      )
    }
    for (let i = 0; i < 5; i++) {
      const k = i * 8
      const pts = [
        [372 + k, 483],
        [372 + k, 286 + k],
        [414 + k, 245 + k],
        [512 + k, 245 + k],
        [565 + k, 195 + k],
        [610, 195 + k],
      ]
      for (let j = 1; j < pts.length; j++) {
        const [x, y] = pts[j - 1],
          [u, v] = pts[j]
        frame.box(
          Math.hypot(u - x, v - y) + 1,
          2,
          1,
          brass,
          (side * (x + u)) / 2,
          (side * (y + v)) / 2,
          Math.atan2(v - y, u - x),
        )
      }
      frame.ring(0, 4, 2, brass, 1, 0.3, 610 * side, side * (195 + k))
    }
    for (const [x, y] of [
      [399, 311],
      [467, 286],
      [581, 261],
    ])
      bolt(frame, side * x, side * y, 2, 10)
  }
  return frame.finish()
}

// Cast mounting ears pass over the outer rim, clear of the ball cage.
export function mounts(scene) {
  const a = assembly(scene, 0, 0, 138, 40)
  for (const t of [1, 7, 9, 15].map((i) => (i * tau) / 16)) {
    const c = Math.cos(t),
      s = Math.sin(t)
    const p = new T.Shape()
    p.moveTo(238, -14)
    p.bezierCurveTo(218, -10, 218, 10, 238, 14)
    p.lineTo(260, 23)
    p.bezierCurveTo(302, 36, 302, -36, 260, -23)
    p.closePath()
    const part = new T.ExtrudeGeometry(p, {
      depth: 15,
      bevelThickness: 2,
      bevelSize: 2,
      bevelSegments: 2,
    })
    a.add(part, 0x986539, 0.32, 0, 0, -15, t)
    a.ring(0, 23, -14, ebony, 2, 0.6, 271 * c, 271 * s, 49)
    a.ring(0, 17, 4, 0x503726, 1.5, 0.5, 270 * c, 270 * s)
    a.ring(12, 16, 6, brass, 1.5, 0.75, 270 * c, 270 * s)
    bolt(a, 270 * c, 270 * s, 6, 10)
    bolt(a, 235 * c, 235 * s, 4, 6)
  }
  a.finish()
}
