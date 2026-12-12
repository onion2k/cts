import { finishMap, shadows, contact } from './lighting.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const light = new T.Vector2(-210, 330)
const metal = new T.ShaderMaterial({
  uniforms: {
    styleId: { value: 0 },
    ...shadows,
    ...contact,
    roll: { value: new T.Vector2(1, 0) },
    finishTex: { value: finishMap() },
    light: { value: light },
  },
  vertexShader: `
 attribute vec3 tint;
 attribute vec3 grain;
 uniform vec2 roll;
 varying vec3 P,N,C,G;
 varying vec2 axisXY;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=mat3(modelMatrix)*normal;
  C=tint;
  G=grain;
  if(grain.z< -1.5) G.xy=mat2(roll.x,-roll.y,roll.y,roll.x)*grain.xy;
  axisXY=mat2(modelMatrix)*grain.xy;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
  fragmentShader: `
 varying vec3 P,N,C,G;
 varying vec2 axisXY;
 uniform vec2 light;
 uniform sampler2D finishTex,shadowDepth;
 uniform mat4 toLight;
 uniform bool softShadows,useContact;
 uniform int styleId;
 uniform sampler2D cameraDepth;
 uniform vec2 viewSize,clipRange;
 float eyeDepth(float d){
   return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
 }
 float contactShade(){
   if(!useContact)return 1.;
   vec2 uv=gl_FragCoord.xy/viewSize;
   float z=eyeDepth(gl_FragCoord.z);
   float occ=0.;
   for(int i=0;i<12;i++){
    float a=float(i)*2.4;
    float radius=1.8+float(i)*1.12;
    vec2 offset=vec2(cos(a),sin(a))*radius/max(620.,viewSize.y);
    float dz=z-eyeDepth(texture2D(cameraDepth,uv+offset).x);
    occ+=smoothstep(1.2+radius*.5,5.+radius,dz)*(1.-smoothstep(65.,175.,dz));
   }
   return 1.-.061*occ;
 }
 float exposure(vec3 p){
   if(!softShadows) return 1.;
   vec3 q=(toLight*vec4(p,1.)).xyz*.5+.5;
   if(any(greaterThan(abs(q.xy-.5),vec2(.495))))return 1.;
   float shade=0.;
   for(int i=0;i<9;i++){
    float a=2.4*float(i);
    vec2 offset=vec2(cos(a),sin(a))*sqrt(float(i))*.00088;
    float gap=q.z-texture2D(shadowDepth,q.xy+offset).r;
    shade+=smoothstep(.0014,.0038,gap);
   }
   return 1.-.055*shade;
 }
 // Reflected studio windows and brass bounce from below the workbench.
 vec3 workshop(vec3 r){
   vec3 sky=mix(vec3(.21,.14,.085),vec3(.29,.36,.44),smoothstep(-.3,.6,r.y));
   float pane=smoothstep(.73,.98,dot(r,normalize(vec3(-.6,.82,.4))));
   float strip=smoothstep(.87,.99,dot(r,normalize(vec3(.9,.32,.15))));
   float floorLight=smoothstep(.86,.99,dot(r,normalize(vec3(.32,-.82,.34))));
   return sky+vec3(1.,.93,.77)*pane*1.5+vec3(.73,.88,1.)*strip+vec3(.92,.58,.3)*floorLight;
 }
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 void main(){
  vec3 n=normalize(N);
  vec2 d=light-P.xy;
  vec3 l=normalize(vec3(d,810.-P.z));
  vec3 view=normalize(cameraPosition-P);
  vec3 halfway=normalize(l+view);
  float r=length(G.xy);
  vec2 radial=axisXY/max(.001,r);
  if(styleId==1||styleId==2){
   float line=1.-smoothstep(.74,.999,n.z);
   float focus=smoothstep(-120.,150.,P.z);
   vec2 coord=P.xy/22.;
   vec2 grid=abs(fract(coord-.5)-.5)/max(fwidth(coord),vec2(.001));
   float rule=1.-smoothstep(.0,.9,min(grid.x,grid.y));
   if(styleId==1){
    vec3 paper=vec3(.028,.17,.36)+vec3(.04,.12,.205)*focus;
    paper+=vec3(.08,.19,.21)*rule*.46;
    vec3 ink=mix(vec3(.27,.61,.85),vec3(.82,.96,1.),focus);
    gl_FragColor=vec4(mix(paper,ink,.84*line)+.018*hash(P.xy),1.);
   }else{
    float edge=pow(1.-abs(dot(n,view)),.7);
    vec3 film=vec3(.04,.62,.52)*(.12+.2*edge);
    gl_FragColor=vec4(film+vec3(.48,1.,.88)*line*.84,1.);
   }
   return;
  }
  vec3 wear=texture2D(finishTex,G.xy/195.).rgb-.5;
  float stain=wear.r+.48*texture2D(finishTex,G.xy/69.).r-.24;
  float groove=hash(vec2(floor(r*3.),7.))-.5;
  float dust=hash(floor(G.xy*2.))-.5;
  float facing=max(0.,dot(n,l));
  // A broad overhead source with a subdued brushed reflection.
  vec2 axis=normalize(light+view.xy*160.);
  float side=clamp(abs(dot(axis,radial)),0.,1.);
  float sheen=pow(side,5.)+.45*pow(1.-side,4.);
  float pool=1./(1.+dot(d,d)*.0000013);
  float spec=pow(max(0.,dot(n,halfway)),12.);
  float edge=1.-smoothstep(.48,1.,n.z);
  float env=.43+.42*facing+.13*pool+.15*spec+
    max(G.z,0.)*(.54*sheen+.26*groove)+dust*.1;
  // Bright bevels and darker side walls give the cast parts a readable profile.
  float bevel=smoothstep(.12,.62,n.z)*edge;
  float rim=pow(max(0.,dot(n,normalize(vec3(.8,-.65,.48)))),8.);
  env+=edge*(.92*pow(facing,3.)+.22*spec+.65*rim)+.33*bevel;
  env*=.68+.32*smoothstep(.04,.6,n.z);
  float ao=mix(.46,1.,smoothstep(232.,308.,length(P.xy)));
  vec3 refl=reflect(-view,n);
  vec3 sky=workshop(refl);
  vec3 alloy=C*vec3(1.,.99,.96);
  float patina=smoothstep(.025,.16,-stain)*smoothstep(.02,.25,C.r-C.b);
  alloy=mix(alloy,vec3(.17,.26,.24),patina*.49);
  float textureDetail=stain*1.08+wear.g*.51+wear.b*.29;
  vec3 color=alloy*(env*.88+textureDetail)+vec3(.018*spec+.02*dust);
  color+=sky*(.047+.62*edge)*mix(vec3(1.),C,.61);
  color+=vec3(1.,.86,.61)*pow(side,16.)*max(G.z,0.)*.085;
  // Contact shading on the numbered face below the projecting grip.
  if(P.z>146. && P.z<158.){
    float grip=length(P.xy-vec2(5.,-7.));
    color*=mix(.47,1.,smoothstep(94.,128.,grip));
  }
  if(P.z<5.)color*=.66;
  if(P.z<110.)color*=ao*(.64+.15*pool);
  if(P.z>200.5 && P.z<201.5 && length(P.xy)<72.){
   // Tarnish and self-shading at the base of the pierced medallion.
   color*=.76+.18*smoothstep(34.,54.,length(P.xy));
  }
  if(G.z< -1.5){
   // Polished steel balls reflect the dark race, its brass lip and the skylight.
   float horizon=smoothstep(-.08,.04,refl.y);
   vec3 base=mix(vec3(.32,.20,.12),vec3(.47,.55,.61),horizon);
   color=base*(.46+.59*abs(refl.y))+sky*.53+vec3(.8)*pow(max(0.,dot(n,halfway)),32.);
   color+=textureDetail*.6;
   color*=.55+.45*smoothstep(0.,.8,n.z);
  }else if(G.z<0.){
   // A dark girdle and a coloured glint opposite the reflected window.
   float crown=max(0., dot(n,view));
   float fire=pow(max(0.,dot(n,halfway)),92.);
   float bounce=pow(max(0.,dot(n,normalize(vec3(.42,-.61,.63)))),5.);
   color=C*(.21+.76*crown+.83*bounce)+sky*.12;
   color+=vec3(1.,.91,.8)*fire*1.45+vec3(.24,.18,.1)*pow(crown,14.);
   color*=.59+.41*smoothstep(.16,.59,crown);
  }
  if(styleId==3){
    float gray=dot(C,vec3(.28,.55,.17));
    vec3 steel=vec3(.84,.92,1.)*gray;
    vec3 finish=steel*(env*.82+.08*dust)+sky*.22*edge;
    if(P.z<59.){

     float strip=pow(max(0.,dot(n,normalize(vec3(-.35,.42,.83)))),12.);
     finish=steel*(.4+.7*facing+1.4*strip+groove*.075);
    }
    if(C.g>C.r+.4)finish=vec3(.2,.85,1.);
    if(P.z>150.&&P.z<155.)finish*=.65;
    gl_FragColor=vec4(finish*exposure(P)*contactShade(),1.);
    return;
  }
  // Exposed edges are burnished through the oxide, with wear tied to
  // the metal coordinates so the pattern turns with its part.
  float worn=smoothstep(.075,.185,stain+.08*wear.g+.035*dust);
  if(G.z>=0. && C.r>.1){
    color=mix(color,vec3(.87,.61,.32),worn*.48*max(edge,.44));
    color*=1.-.27*smoothstep(.085,.18,-stain+.06*dust);
  }
  float visibility=exposure(P)*contactShade();
  color*=mix(vec3(.78,.88,1.),vec3(1.),visibility)*visibility;
  // Firelight from two recesses behind the pipe runs. Keep the black dial
  // shielded from the spill so the pointer remains easy to read.
  float outside=smoothstep(191.,278.,length(P.xy));
  vec2 vent=P.xy-vec2(-333.,89.);
  vec2 returnVent=P.xy-vec2(346.,-173.);
  float heat=1./(1.+dot(vent,vent)*.000052)+.82/(1.+dot(returnVent,returnVent)*.000057);
  float warm=outside*heat*.85;
  vec3 source=normalize(vec3(P.x<0.?-vent:-returnVent,-48.-P.z));
  float back=pow(max(dot(n,source),0.),2.);
  vec3 amber=vec3(1.,.57,.22);
  color+=amber*warm*(.06+1.42*back+.36*edge+.48*(1.-smoothstep(-105.,36.,P.z)));
  color+=vec3(.85,.39,.12)*outside*.022;
  color*=mix(vec3(1.),vec3(1.02,1.,.90),outside);
  // Strip lights reflected in the curved copper runs.
  float pipeMask=step(.09,G.z)*(1.-step(.14,G.z))*outside;
  float stripLight=pow(max(0.,dot(n,normalize(vec3(-.43,0.,.903)))),58.)+
                   pow(max(0.,dot(n,normalize(vec3(0.,.42,.91)))),58.);
  color+=pipeMask*vec3(.41,.32,.20)*stripLight;
  color+=outside*vec3(.58,.34,.13)*pow(max(0.,dot(n,halfway)),75.)*.37;
  float glint=pow(max(0.,dot(n,normalize(vec3(-.48,.38,.78)))),35.);
  color+=vec3(1.,.86,.58)*glint*edge*.6;
  // A soft shoulder on bright metal.
  color+=vec3(.012,.006,.002)*(1.-smoothstep(.02,.42,color.r));
  color= max(vec3(0.),(color-.23)*1.08+.219);
  vec3 excess=max(color-.78,0.);
  color=min(color,vec3(.78))+.22*(1.-exp(-excess/.25));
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
  function ring(
    inner,
    outer,
    h,
    color,
    b = 1,
    brush = 0.65,
    x = 0,
    y = 0,
    wall = 3,
  ) {
    b = Math.min(b, (outer - inner) * 0.45)
    const profile = [
      [inner, h - b - 2],
      [inner, h - b],
      [inner + b, h],
      [outer - b, h],
      [outer, h - b],
      [outer, h - b - wall],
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
  function shape(
    path,
    z,
    color,
    b = 1,
    brush = 0.35,
    bevelSize = b,
    depth = 3,
  ) {
    add(
      new T.ExtrudeGeometry(path, {
        depth,
        bevelThickness: b,
        bevelSize,
        bevelSegments: 1,
        curveSegments: 10,
      }),
      color,
      brush,
      0,
      0,
      z - depth - b,
    )
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), metal)
    mesh.layers.enable(1)
    root.add(mesh)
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

// The alpha of the painted lettering defines the floor of each incision.
// Sample the two lips in the light direction, transformed into local space.
export function inscribe(parent, size, z, paint, res = 1024) {
  const plate = decal(parent, size, z, paint, res)
  const ink = plate.material.map
  ink.colorSpace = T.NoColorSpace
  plate.material.dispose()
  plate.material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ink: { value: ink },
      styleId: metal.uniforms.styleId,
      light: { value: light },
      width: { value: size },
    },
    vertexShader: `
   varying vec2 coord, across;
   uniform vec2 light;
   uniform float width;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    vec2 source=normalize(light-world.xy+(cameraPosition.xy-world.xy)*.24);
    across=source*mat2(modelMatrix)*.93/width;
    coord=uv;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
    fragmentShader: `
   varying vec2 coord,across;
   uniform sampler2D ink;
   uniform int styleId;
   void main(){
    vec4 floorColor=texture2D(ink,coord);
    float nearLip=texture2D(ink,coord-across).a;
    float farLip=texture2D(ink,coord+across).a;
    float relief=farLip-nearLip;
    vec3 face=floorColor.rgb/max(.01,floorColor.a);
    vec3 cut=mix(vec3(.045,.029,.018),vec3(.91,.75,.5),smoothstep(.04,.95,relief));
    vec3 surface=mix(cut,face*(.98+.19*relief),smoothstep(.04,.68,floorColor.a));
    if(styleId!=0){
     vec3 accent=styleId==2?vec3(.44,1.,.83):vec3(.66,.91,1.);
     surface=mix(accent,vec3(.97,1.,1.),smoothstep(.74,.92,face.b))*(.96+.13*relief);
    }
    gl_FragColor=vec4(surface,max(floorColor.a,max(nearLip,farLip)*.8));
   }`,
  })
  return plate
}

// The radiograph accumulates light through the clockwork, while the scale
// remains opaque so the marks and the capture pointer are always readable.
const radiograph = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `varying vec3 n; varying float z;
 void main(){n=normalMatrix*normal;z=(modelMatrix*vec4(position,1.)).z;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 n; varying float z;
 void main(){
 float rim=pow(1.-abs(normalize(n).z),.65);
 float brightness=(.048+.54*rim)*mix(.45,1.,smoothstep(-120.,75.,z));
 gl_FragColor=vec4(vec3(.29,.95,.83)*brightness,1.);
 }`,
})
export function metalStyle(mode, mechanics) {
  metal.uniforms.styleId.value = mode
  mechanics.traverse((obj) => {
    if (obj.material === metal || obj.material === radiograph)
      obj.material = mode === 2 ? radiograph : metal
  })
}
