import * as T from "three";
import { start, span, slope, bow, exampleCooldown, ordinate } from "./iris-geometry";

// Schematic latent trajectories. Each label k selects one integral curve.
// Denoising goes from noise to image, so arrows depict the step Δz = Δt v
// for decreasing model time. A sealed reference shortens every update.
// This is illustrative geometry, not an estimate of measured model speeds.
const residual = (100 - exampleCooldown) / 100;
const anchors = Array.from({ length: 36 }, (_, i) => {
  const x = -0.457 + Math.floor(i / 6) * 0.154;
  const row = (i % 6) - 3;
  return [x, (row < 0 ? row : row + 1) * 0.117];
});

// The same family of curves drives the etched projection, finite-displacement
// arrows and the illuminated sample path above it. The field stays fixed.
const field = `
uniform float clock, chill, strength;
const float pi=3.14159265;
float bend(float x) {return ${slope}*x+${bow}*sin(2.*pi*x);}
float motion() {return mix(1.,${residual},chill);}
vec3 state(float x,float k) {
  float rim=1.-4.*k*k;
  float arch=cos(pi*x);
  return vec3(x,k+rim*bend(x),.008+.087*arch*arch*rim*rim);
}
`;
const plateFrag =
  field +
  `
float contour(float phase,float width){
  float stepSize=max(fwidth(phase),.0001);
  return (1.-smoothstep(width-.46,width+.46,abs(fract(phase+.5)-.5)/stepSize))
          *(1.-smoothstep(.42,.93,stepSize));
}
varying vec2 p;
float grain(vec2 xy){
  vec3 u=fract(xy.xyx*vec3(.1031,.11369,.13787));
  u+=dot(u,u.yzx+19.19);
  return fract((u.x+u.y)*u.z);
}
void main(){
  float h=bend(p.x);
  // Inverse of y=k+(1-4k²)h, selecting the root inside the plate.
  float k=2.*(p.y-h)/(1.+sqrt(max(0.,1.+16.*h*(h-p.y))));
  float center=exp(-6.*dot(p,p));
  float arc=exp(-17.*abs(k));
  float lines=contour(k*14.,.52);
  float rule=max(contour(p.x*12.,.38),contour(p.y*12.,.38));
  float edge=.5-max(abs(p.x),abs(p.y));
  float rim=1.-smoothstep(.68,1.66,edge/max(.00001,fwidth(edge)));
  float dust=grain(floor((p+.5)*141.));
  float snow=pow(dust,11.)*(.032+.21*chill);
  float source=exp(-18.*distance(p,vec2(${start},bend(${start}))));
  float sheen=exp(-36.*pow(abs(p.x*.62+p.y*.98+.74*sin(clock*.21)),2.));
  vec3 ink=mix(vec3(.005,.028,.077),vec3(.016,.145,.32),center);
  ink+=vec3(.13,.54,.91)*arc*.31*motion();
  ink+=vec3(.48,.79,1.)*(rule*.041+lines*.12+sheen*.038+snow);
  ink+=vec3(.52,.89,1.)*(source*.63+exp(-edge*38.)*.08);
  gl_FragColor=vec4(mix(ink,vec3(.76,.97,1.),rim),strength);
  #include <colorspace_fragment>
}`;

// A fixed sampling lattice in trajectory coordinates. Each arrow is the
// displacement along its own curve, anchored at the same state in both views.
function arrows(uniforms: Record<string, T.IUniform>) {
  const g = new T.InstancedBufferGeometry();
  const arrow = new T.PlaneGeometry(1, 1, 1, 1);
  g.setAttribute("position", arrow.getAttribute("position"));
  g.index = arrow.index;
  g.instanceCount = anchors.length;
  g.setAttribute("anchor", new T.InstancedBufferAttribute(new Float32Array(anchors.flat()), 2));
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader:
        field +
        `
      attribute vec2 anchor;
      varying vec2 uv0;
      varying float glint;
      void main(){
        float x=anchor.x,k=anchor.y;
        vec3 a=state(x,k);
        vec3 b=state(x+.113*motion(),k);
        vec3 d=b-a;
        vec3 across=normalize(vec3(-d.y,d.x,0.));
        uv0=position.xy+vec2(.5,0.);
        vec3 p=mix(a,b,uv0.x)+across*uv0.y*.046;
        glint=.5+.5*cos(6.*x-1.09*clock-k);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      uniform float strength,chill;
      varying vec2 uv0;
      varying float glint;
      void main(){
        float shaft=mix(.072,.55*(1.-uv0.x)/.32,step(.68,uv0.x));
        float aa=max(fwidth(uv0.y),.015);
        float mask=1.-smoothstep(shaft-.5*aa,shaft+.5*aa,abs(uv0.y));
        gl_FragColor=vec4(mix(vec3(.23,.66,1.),vec3(.79,.98,1.),glint),
                        strength*mask*(.71+.28*glint)*(1.-.75*chill));
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 23;
  return mesh;
}

export function windPlate() {
  const group = new T.Group();
  const uniforms = {
    clock: { value: 0 },
    chill: { value: 0 },
    travel: { value: 1 },
    sampling: { value: 0 },
    strength: { value: 1 },
  };
  const base = new T.Mesh(
    new T.BoxGeometry(1, 1, 0.038),
    new T.MeshBasicMaterial({ color: "#1e476a", transparent: true }),
  );
  base.position.z = -0.02;
  base.renderOrder = 18;
  const edge = new T.LineSegments(
    new T.EdgesGeometry(base.geometry),
    new T.LineBasicMaterial({ color: "#8edcff", transparent: true }),
  );
  edge.position.copy(base.position);
  edge.renderOrder = 19;
  const pane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: plateFrag,
    }),
  );
  pane.renderOrder = 20;
  group.add(base, edge, pane, arrows(uniforms));

  // Keep the full path faintly visible ahead of the denoising step.
  // Its illuminated segment ends at the current sample.
  const path = new T.Mesh(
    new T.PlaneGeometry(1, 1, 100, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader:
        field +
        `
    varying vec2 coord;
    void main(){
      coord=uv;
      float x=${start}+uv.x*${span}*motion();
      vec3 p=state(x,0.);
      vec3 d=state(x+.001,0.)-p;
      vec3 across=normalize(vec3(-d.y,d.x,0.));
      p+=(uv.y-.5)*.11*across;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    varying vec2 coord;
    uniform float strength,clock,travel,sampling;
    void main(){
      float r=abs(coord.y-.5);
      float light=pow(.5+.5*cos(coord.x*6.28-clock*.88),5.);
      float core=1.-smoothstep(.038,.087+.04*light,r);
      gl_FragColor=vec4(mix(vec3(.09,.54,1.),vec3(.94,1.,1.),core),
                          strength*(1.-.84*sampling*smoothstep(travel,travel+.035,coord.x))*min(1.,core+exp(-r*9.)*(.55+.45*light)));
      #include <colorspace_fragment>
    }`,
    }),
  );
  path.renderOrder = 24;
  path.frustumCulled = false;
  group.add(path);

  const dots = new T.InstancedMesh(
    new T.SphereGeometry(0.009, 10, 8),
    new T.MeshBasicMaterial({ color: "#b0e8ff", transparent: true }),
    anchors.length,
  );
  // Project the same coordinates on the CPU for the ring and arrow tails.
  function point(x: number, k: number, p: T.Vector3) {
    const rim = 1 - 4 * k * k;
    return p.set(x, ordinate(x, k), 0.008 + 0.087 * Math.cos(Math.PI * x) ** 2 * rim * rim);
  }
  const matrix = new T.Matrix4(),
    v = new T.Vector3();
  anchors.forEach(([x, k], index) => dots.setMatrixAt(index, matrix.makeTranslation(point(x, k, v))));
  dots.renderOrder = 22;
  const origin = new T.Mesh(
    new T.SphereGeometry(0.025, 24, 16),
    new T.MeshBasicMaterial({ color: "#ffffff", transparent: true }),
  );
  const tip = new T.Mesh(
    new T.SphereGeometry(0.016, 20, 16),
    new T.MeshBasicMaterial({ color: "#dcfaff", transparent: true }),
  );
  const orbit = new T.Mesh(
    new T.TorusGeometry(0.051, 0.003, 6, 64),
    new T.MeshBasicMaterial({ color: "#b1ebff", transparent: true }),
  );
  point(start, 0, origin.position);
  orbit.position.copy(origin.position);
  origin.renderOrder = tip.renderOrder = orbit.renderOrder = 25;
  group.add(dots, origin, tip, orbit);
  return {
    group,
    update(time: number, cool: number, amount: number, travel: number, sampling: number) {
      group.visible = amount > 0.001;
      if (!group.visible) return;
      uniforms.clock.value = time;
      uniforms.chill.value = cool;
      uniforms.travel.value = travel;
      uniforms.sampling.value = sampling;
      uniforms.strength.value = amount;
      base.material.opacity = amount;
      edge.material.opacity = 0.83 * amount;
      dots.material.opacity = amount * (0.54 + 0.34 * cool);
      tip.material.opacity = amount * sampling;
      origin.material.opacity = amount;
      orbit.material.opacity = amount * (0.74 + 0.17 * Math.sin(0.82 * time));
      tip.scale.setScalar(1.55 - 0.72 * cool);
      point(start + travel * span * T.MathUtils.lerp(1, residual, cool), 0, tip.position);
    },
  };
}
