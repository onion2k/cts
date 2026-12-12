import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const light = new T.Vector2(-210, 330)
const metal = new T.ShaderMaterial({
  uniforms: { light: { value: light } },
  vertexShader: `
 attribute vec3 tint;
 attribute vec3 grain;
 varying vec3 P,N,C,G;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=normalMatrix*normal;
  C=tint;
  G=grain;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
  fragmentShader: `
 varying vec3 P,N,C,G;
 uniform vec2 light;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 void main(){
  vec3 n=normalize(N);
  vec2 d=light-P.xy;
  vec3 l=normalize(vec3(d,285.));
  float r=length(G.xy);
  vec2 radial=G.xy/max(.001,r);
  float groove=hash(vec2(floor(r*3.),7.))-.5;
  float dust=hash(floor(G.xy*2.))-.5;
  float facing=max(0.,dot(n,l));
  float side=dot(normalize(light+vec2(.1)),radial);
  float sheen=pow(abs(side),5.)+.42*pow(1.-abs(side),4.);
  float pool=1./(1.+dot(d,d)*.000006);
  float spec=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),22.);
  float edge=1.-smoothstep(.64,1.,n.z);
  float env=.21+.52*facing+.27*pool+.72*spec+
   G.z*(.8*sheen+.29*groove)+dust*.15;
  env+=edge*(.35+1.6*pow(facing,3.)+.65*sin(8.*n.x+3.*n.y));
  float ao=smoothstep(240.,304.,length(P.xy))*0.56+.44;
  float glint=pow(abs(side),36.);
  env+=G.z*(.45*glint+.16*groove);
  vec3 color=C*env+vec3(.028*spec+.03*dust);
  if(P.z<5.)color*=.72;
  if(P.z<120.)color*=ao*(.54+.34*pool);
  if(G.z<0.){
   float facet=dot(n,normalize(vec3(-.45,.65,.6)));
   float fire=pow(max(0.,dot(n,normalize(l+vec3(0,0,1)))),26.);
   color=C*(.28+1.05*abs(facet)+.5*facing)+vec3(1.,.87,.7)*fire;
  }
  gl_FragColor=vec4(color,1.);
 }`,
})
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const circle = Math.PI * 2
// Batch each independently moving assembly into a single draw call.
export function assembly(parent, x, y, z, segments = 160) {
  const root = group(parent, x, y, z),
    pieces = []
  function add(geo, color, brush = 0, x = 0, y = 0, z = 0, a = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    const p = g.attributes.position
    const tint = new Float32Array(p.count * 3),
      grain = new Float32Array(p.count * 3)
    const rgb = new T.Color(color).convertLinearToSRGB().toArray()
    for (let i = 0; i < p.count; i++) {
      tint.set(rgb, i * 3)
      grain.set([p.getX(i), p.getY(i), brush], i * 3)
    }
    g.setAttribute('tint', new T.BufferAttribute(tint, 3))
    g.setAttribute('grain', new T.BufferAttribute(grain, 3))
    g.rotateZ(a).translate(x, y, z)
    pieces.push(g)
  }
  function ring(inner, outer, h, color, b = 1, brush = 0.65, x = 0, y = 0) {
    b = Math.min(b, (outer - inner) * 0.45)
    const profile = [
      [inner, h - b - 2],
      [inner, h - b],
      [inner + b, h],
      [outer - b, h],
      [outer, h - b],
      [outer, h - b - 2],
    ]
    // Each bevel has a crisp edge.
    const pts = []
    for (let i = 1; i < profile.length; i++) {
      for (let j = 0; j < (outer < 20 ? 24 : segments); j++) {
        const step = circle / (outer < 20 ? 24 : segments)
        for (const [k, t] of [
          [i - 1, j],
          [i, j],
          [i, j + 1],
          [i - 1, j],
          [i, j + 1],
          [i - 1, j + 1],
        ]) {
          const [r, height] = profile[k]
          pts.push(Math.cos(t * step) * r, Math.sin(t * step) * r, height)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.computeVertexNormals()
    add(geo, color, brush, x, y)
  }
  function box(w, h, z, color, x = 0, y = 0, a = 0) {
    add(new T.BoxGeometry(w, h, 1), color, 0, x, y, z, a)
  }
  function shape(path, z, color, b = 1, brush = 0.35, bevelSize = b) {
    add(
      new T.ExtrudeGeometry(path, {
        depth: 3,
        bevelThickness: b,
        bevelSize,
        bevelSegments: 1,
        curveSegments: 10,
      }),
      color,
      brush,
      0,
      0,
      z - 3 - b,
    )
  }
  function finish() {
    root.add(new T.Mesh(mergeGeometries(pieces), metal))
    pieces.length = 0
    return root
  }
  return { root, ring, box, shape, finish, add }
}
export function decal(parent, size, z, paint, res = 1024) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = res
  const c = canvas.getContext('2d')
  c.translate(res / 2, res / 2)
  c.scale(res / size, res / size)
  paint(c)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.position.z = z
  parent.add(mesh)
  return mesh
}
